품절된 상품을 기다리느라 하루에 몇 번씩 새로고침하고 있다면, 파이썬 50줄 정도로 재입고 순간에 텔레그램 알림을 받을 수 있습니다. 표준 라이브러리만 쓰고, 설치할 패키지는 없습니다.

## 핵심: "품절인지"를 어떻게 판단하나

쇼핑몰마다 화면이 달라서 여기서 가장 많이 막힙니다. 순서를 두 단계로 두면 대부분의 쇼핑몰에서 통합니다.

**1순위. 구조화 데이터(JSON-LD)**
검색엔진에 상품 정보를 알려 주려고 페이지 안에 이런 덩어리를 넣어 두는 쇼핑몰이 많습니다.

```html
<script type="application/ld+json">
{"@type":"Product","offers":{"availability":"https://schema.org/OutOfStock"}}
</script>
```

`OutOfStock`이면 품절, `InStock`이면 구매 가능입니다. 화면 디자인이 바뀌어도 이 값은 잘 안 바뀌어서 가장 안정적입니다.

**2순위. 화면 글자**
JSON-LD가 없으면 페이지 글자에 '품절', '일시품절', 'SOLD OUT'이 있는지로 판단합니다. 상품 설명에 '품절 임박' 같은 말이 들어 있으면 오판할 수 있어서, 실제로 쓸 때는 구매 버튼 근처만 잘라서 보는 게 좋습니다.

## 전체 코드

```python
import json, os, re, urllib.request, urllib.parse

PRODUCTS = {  # 이름: 상품 페이지 주소
    "등록 상품 A": os.environ.get("URL_A", "https://example.com/product/123"),
}
SOLD_OUT_WORDS = ["품절", "일시품절", "SOLD OUT", "Sold out"]
TOKEN = os.environ.get("TG_TOKEN", "")
CHAT_ID = os.environ.get("TG_CHAT_ID", "")
STATE_FILE = "state.json"

def send(text):
    if not TOKEN:
        print("[미전송]", text); return
    data = urllib.parse.urlencode({"chat_id": CHAT_ID, "text": text}).encode()
    urllib.request.urlopen(f"https://api.telegram.org/bot{TOKEN}/sendMessage", data, timeout=10)

def in_stock(html):
    # 1순위: 검색엔진용 구조화 데이터(JSON-LD)의 availability
    for block in re.findall(r'<script[^>]*application/ld\+json[^>]*>(.*?)</script>', html, re.S):
        m = re.search(r'"availability"\s*:\s*"[^"]*/(InStock|OutOfStock|SoldOut|PreOrder)"', block)
        if m:
            return m.group(1) in ("InStock", "PreOrder")
    # 2순위: 화면 글자에 품절 문구가 있는지
    text = re.sub(r"<[^>]+>", " ", html)
    return not any(w in text for w in SOLD_OUT_WORDS)

def main():
    try:
        state = json.load(open(STATE_FILE))
    except FileNotFoundError:
        state = {}
    for name, url in PRODUCTS.items():
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            html = urllib.request.urlopen(req, timeout=15).read().decode("utf-8", "ignore")
        except Exception as e:
            print(name, "읽기 실패:", e); continue
        now = in_stock(html)
        before = state.get(url)
        if before is False and now:          # 품절 → 구매 가능으로 바뀐 순간만
            send(f"[재입고] {name}\n품절 → 구매 가능\n{url}")
        state[url] = now
    json.dump(state, open(STATE_FILE, "w"), ensure_ascii=False)

if __name__ == "__main__":
    main()
```

## 동작 확인

품절 페이지 → 품절 → 재입고 → 재입고 → (JSON-LD 없는) 품절 → 재입고 순서로 같은 주소의 내용을 바꿔 가며 돌린 결과입니다.

```
== soldout
== soldout
== instock
[미전송] [재입고] 등록 상품 A
품절 → 구매 가능
== instock
== noschema
== instock
[미전송] [재입고] 등록 상품 A
품절 → 구매 가능
```

알림은 **품절에서 구매 가능으로 바뀌는 순간에만** 갑니다. 계속 구매 가능한 상태로 있으면 다시 보내지 않습니다. 이전 상태를 `state.json`에 저장해 두기 때문입니다.

## 막히기 쉬운 부분

**1. 옵션별 품절**
"블랙 M만 품절"처럼 옵션마다 재고가 다르면 페이지 전체로는 판단이 안 됩니다. 옵션 재고는 보통 페이지 안 JSON이나 별도 요청으로 받아 오므로, 브라우저 개발자 도구의 네트워크 탭에서 재고 값을 주는 요청을 찾아 그 주소를 확인하는 편이 정확합니다.

**2. 너무 짧은 간격**
1분보다 짧게 확인하면 쇼핑몰에 부담을 주고 차단될 수 있습니다. 5분 간격 정도를 권합니다.

**3. 봇을 막는 쇼핑몰**
로그인이 필요한 페이지나 자동 접속을 막는 곳은 이 방식으로 읽히지 않습니다.

## 5분마다 돌리기

```
*/5 * * * * cd /home/me/restock && TG_TOKEN=... TG_CHAT_ID=... python3 restock.py
```

---

여러 쇼핑몰 상품을 한꺼번에 걸어 두고 싶거나 서버 운영이 번거롭다면, 상품 주소만 보내 주시면 봇 설정부터 첫 달 운영까지 대신 해 드립니다. 가능 여부는 주문 전에 먼저 확인해 드립니다. → [크몽: 사이트 새글·재고·가격 텔레그램 알림봇](https://kmong.com/gig/894048)

방법별 비교는 [재입고 알림 텔레그램으로 받기](https://yeogreenji.github.io/restock-alert/)에 정리했습니다.
