# -*- coding: utf-8 -*-
# 출처: app/engine_science/도구/큐원목소리.py — 처리 장치 고르기에 MPS(애플 칩) 길을 더하고, 엔진 칸·장치를 인자·환경으로 받게 고침
"""로컬 목소리 엔진(Qwen3-TTS · 코드·모델 아파치 2.0)으로 여러 줄을 한 번에 읽는다 — 모델은 한 번만 올린다.
쓰기: <엔진 파이썬> qwen_voice.py <일감.json>  (이름이 qwen_tts 면 패키지를 가린다)
일감.json = [{"text": 읽을 글, "ref_audio": 견본.wav, "ref_text": 견본 문장, "out": 만들 wav, "language": "Japanese" 또는 "Korean" 등}, ...]
환경: HP_QWEN_DIR(엔진 칸 — 없으면 이 파이썬 위치에서 셋 위), HP_QWEN_DEVICE(auto=cuda 있으면 cuda 아니면 cpu | cuda | mps | cpu),
      HP_QWEN_BATCH(한 번에 읽을 줄 수).
줄마다 「줄 <번호> <초>초 · 소리 <초>초」를 찍는다(속도 측정용). 쓰다 만 소리는 _쓰는중.wav 로 두고 다 쓴 뒤 이름을 바꾼다."""
import os, sys, io, json, time, ctypes, threading

엔진칸 = os.environ.get('HP_QWEN_DIR') or os.path.dirname(os.path.dirname(os.path.dirname(sys.executable)))
os.environ.setdefault('HF_HOME', os.path.join(엔진칸, 'hf'))
os.environ.setdefault('HF_HUB_OFFLINE', '1')   # 받아 둔 모델만(인터넷 없어도 돎)
os.environ.setdefault('PYTORCH_ENABLE_MPS_FALLBACK', '1')   # MPS 에 없는 연산은 처리 장치로
sys.stdout.reconfigure(encoding='utf-8', errors='replace')


def 메모리GB():
    if os.name != 'nt':
        try: return os.sysconf('SC_PHYS_PAGES') * os.sysconf('SC_PAGE_SIZE') / 1024 ** 3
        except (ValueError, OSError): return 8.0
    class 상태(ctypes.Structure):
        _fields_ = [('l', ctypes.c_ulong), ('m', ctypes.c_ulong), ('전체', ctypes.c_ulonglong), ('빈', ctypes.c_ulonglong), ('a', ctypes.c_ulonglong), ('b', ctypes.c_ulonglong), ('c', ctypes.c_ulonglong), ('d', ctypes.c_ulonglong), ('e', ctypes.c_ulonglong)]
    s = 상태(); s.l = ctypes.sizeof(상태)
    try: ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(s)); return s.전체 / 1024 ** 3
    except Exception: return 8.0


def 고르기(장치, 칩GB, 메모리):
    '''(모델, 묶음 수) — 원본 잰 값: 1.7B 8줄 칩 9.5GB · 0.6B 8줄 7.6GB · 0.6B 4줄 4.2GB · 처리 장치 0.6B 4줄 메모리 10.3GB'''
    if 장치 == 'cuda':
        if 칩GB >= 11.5: return '1.7B', 8
        if 칩GB >= 7.5: return '0.6B', 8
        return '0.6B', 4
    if 장치 == 'mps': return '0.6B', (4 if 메모리 >= 15 else 1)   # 통합 메모리 — 0.6B 만
    return '0.6B', (4 if 메모리 >= 15 else 1)


def 장치고르기(torch):
    원 = (os.environ.get('HP_QWEN_DEVICE') or 'auto').lower()
    if 원 == 'cuda' or (원 == 'auto' and torch.cuda.is_available()): return 'cuda'
    # MPS 는 지정할 때만: 11-10 M1 Pro 측정 — sdpa 는 프로세스가 죽고, eager+float32 는 처리 장치보다 느리고(61자 121.8초 vs 46.4초),
    # float16 은 생성 중 RuntimeError(처리 장치로 내려감)
    if 원 == 'mps' and getattr(torch.backends, 'mps', None) and torch.backends.mps.is_available(): return 'mps'
    return 'cpu'


def 모델자리(이름):
    긴 = f'Qwen3-TTS-12Hz-{이름}-Base'
    p = os.path.join(엔진칸, 'models', 긴)
    if os.path.isfile(os.path.join(p, 'model.safetensors')): return p
    try:
        from huggingface_hub import snapshot_download
        return snapshot_download(f'Qwen/{긴}', local_files_only=True)
    except Exception: return None


def 한도초(g, 장치):
    '''한 묶음 시간 한도 — 글 길이에 비례(원본: 칩 ×2, 처리 장치 ×10). MPS 는 그 사이(×5)'''
    return 180 + sum(len(x['text']) for x in g) / 6.5 * {'cuda': 2, 'mps': 5}.get(장치, 10)


if __name__ == '__main__':
    def 올림시계(초):
        def 못올림(): print(f'  ✗ 목소리 엔진을 {초}초 안에 못 올렸어요', flush=True); os._exit(8)
        t = threading.Timer(초, 못올림); t.daemon = True; t.start(); return t
    _재기 = 올림시계(900)
    import soundfile as sf, torch
    from qwen_tts import Qwen3TTSModel
    일감 = json.load(io.open(sys.argv[1], encoding='utf-8'))
    t0 = time.time()
    장치 = 장치고르기(torch)
    칩 = torch.cuda.get_device_properties(0).total_memory / 1024 ** 3 if 장치 == 'cuda' else 0.0
    모델, 묶음 = 고르기(장치, 칩, 메모리GB())
    if os.environ.get('HP_QWEN_BATCH'): 묶음 = max(1, int(os.environ['HP_QWEN_BATCH']))
    자리 = 모델자리(모델) or 모델자리('0.6B' if 모델 == '1.7B' else '1.7B')
    if not 자리: sys.exit('로컬 목소리 모델이 없습니다 — node scripts/setup.cjs voice-qwen 으로 설치하세요')
    torch.manual_seed(1234)

    def 올리기(장):
        if 장 == 'cpu': torch.set_num_threads(os.cpu_count() or 4)
        # MPS 는 bfloat16 이 일부 연산에서 막혀 float32 로(메모리는 0.6B 기준 넉넉함)
        dtype = torch.bfloat16 if 장 == 'cuda' else torch.float32
        if os.environ.get('HP_QWEN_DTYPE') in ('float16', 'bfloat16', 'float32') and 장 != 'cpu': dtype = getattr(torch, os.environ['HP_QWEN_DTYPE'])   # 측정용
        # MPS + sdpa 는 머리 수가 다른 주의(질의 16 · 열쇠 8)에서 matmul 모양 오류로 프로세스가 죽는다(torch 2.6, 11-10 잰 것) → eager
        attn = 'eager' if 장 == 'mps' else 'sdpa'
        return Qwen3TTSModel.from_pretrained(자리, device_map={'cuda': 'cuda:0', 'mps': 'mps', 'cpu': 'cpu'}[장], dtype=dtype, attn_implementation=attn)

    _재기.cancel(); _재기 = 올림시계(300 if 장치 != 'cpu' else 900)
    m = 올리기(장치); _재기.cancel()
    print(f'엔진 올림 {time.time() - t0:.0f}초 · {os.path.basename(자리)} · 장치 {장치} · 한 번에 {묶음}줄', flush=True)
    틀들 = {}

    def 틀(j):
        k = (j['ref_audio'], j['ref_text'])
        if k not in 틀들: 틀들[k] = m.create_voice_clone_prompt(ref_audio=j['ref_audio'], ref_text=j['ref_text'])
        return 틀들[k]

    def 읽기(g):
        여럿 = len(g) > 1
        w, sr = m.generate_voice_clone(text=[x['text'] for x in g] if 여럿 else g[0]['text'], language=[x.get('language', 'Korean') for x in g] if 여럿 else g[0].get('language', 'Korean'),
                                       voice_clone_prompt=틀(g[0]) * len(g) if 여럿 else 틀(g[0]))
        for x, a in zip(g, w):
            if len(a) < sr * 0.1: raise RuntimeError('소리가 비었음')
            임시 = x['out'][:-4] + '_쓰는중.wav'; sf.write(임시, a, sr)
            if sf.info(임시).frames != len(a): raise RuntimeError('소리를 다 쓰지 못했음')
            os.replace(임시, x['out'])
        return sum(len(a) for a in w) / sr

    def 시계(g):
        def 넘음(): print(f'  ✗ {끝낸 + 1}번째 줄부터 {한도초(g, 장치):.0f}초 안에 못 끝냈어요', flush=True); os._exit(7)
        t = threading.Timer(한도초(g, 장치), 넘음); t.daemon = True; t.start(); return t

    끝낸 = 0
    남은 = sorted(일감, key=lambda j: (j['ref_audio'], j.get('language', 'Korean'), -len(j['text']))); 칸 = 묶음
    while 남은:
        # CPU 다국어 생성은 한 줄씩: 첫 결과를 빨리 저장하고 긴 묶음 시간 초과를 피한다.
        이번칸 = 1 if 장치 == 'cpu' and 남은[0].get('language', 'Korean') != 'Korean' else 칸
        g = [x for x in 남은[:이번칸] if (x['ref_audio'], x.get('language', 'Korean')) == (남은[0]['ref_audio'], 남은[0].get('language', 'Korean'))]
        print(f"읽기 시작 · {g[0].get('language', 'Korean')} · {len(g)}줄 · 장치 {장치}", flush=True)
        재기 = 시계(g); 시작 = time.time()
        try:
            초 = 읽기(g); 재기.cancel()
        except Exception as e:
            재기.cancel()
            메모리 = 'memory' in str(e).lower() or type(e).__name__ == 'OutOfMemoryError'
            if 장치 == 'cuda': torch.cuda.empty_cache()
            if 칸 > 1:
                칸 = max(1, 칸 // 2); print(f'  {"메모리가 모자라" if 메모리 else "다시 읽어"} 한 번에 {칸}줄로 줄입니다: {type(e).__name__}', flush=True); continue
            if 장치 != 'cpu':
                print(f'  {장치} 에서 못 읽어 처리 장치로 다시 올립니다: {type(e).__name__}', flush=True)
                del m; 장치 = 'cpu'; 틀들.clear(); _재기 = 올림시계(900); m = 올리기('cpu'); _재기.cancel(); continue
            print(f'  줄을 못 읽음: {type(e).__name__}: {str(e)[:160]}', flush=True); sys.exit(f'{끝낸 + 1}번째 줄을 못 읽음')
        끝낸 += len(g); 남은 = 남은[len(g):]
        print(f'  줄 {끝낸}/{len(일감)} · {time.time() - 시작:.1f}초 · 소리 {초:.1f}초 · 글 {sum(len(x["text"]) for x in g)}자 · 장치 {장치}', flush=True)
