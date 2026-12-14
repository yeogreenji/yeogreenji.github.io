관심 종목 공시를 놓치지 않으려고 DART를 하루에 몇 번씩 새로고침하고 있다면, 파이썬 40줄 정도로 텔레그램 알림을 받을 수 있습니다. 아래 코드는 2026년 12월 14일 실제 DART RSS로 돌려 보고 결과까지 확인한 버전입니다.

## 준비물

- 텔레그램 봇 토큰: 텔레그램에서 `@BotFather`에게 `/newbot`을 보내면 받습니다.
- 내 채팅 ID: 만든 봇에게 아무 말이나 보낸 뒤 `https://api.telegram.org/bot<토큰>/getUpdates`를 열면 `chat.id`에 있습니다.
- 파이썬 3 (표준 라이브러리만 씁니다. 설치할 패키지 없음)

## DART 최근 공시 RSS

`https://dart.fss.or.kr/api/todayRSS.xml`을 열면 최근 공시 50건이 나옵니다. 제목이 이런 형태라서 회사명으로 거르기 쉽습니다.

```
(유가)동성제약 - [기재정정]단일판매ㆍ공급계약체결
(코스닥)KD - 최대주주변경
```

`(시장)회사명 - 공시명` 구조를 정규식 `\((.+?)\)(.+?) - (.+)`로 나누면 됩니다.

## 전체 코드

```python
import json, os, re, urllib.request, urllib.parse
import xml.etree.ElementTree as ET

RSS = os.environ.get("RSS_URL", "https://dart.fss.or.kr/api/todayRSS.xml")
WATCH = ["동성제약", "KD"]          # 관심 종목(회사명)
TOKEN = os.environ.get("TG_TOKEN", "")  # @BotFather 토큰
CHAT_ID = os.environ.get("TG_CHAT_ID", "")
SEEN_FILE = "seen.json"

def load_seen():
    try:
        return set(json.load(open(SEEN_FILE)))
    except FileNotFoundError:
        return set()

def send(text):
    if not TOKEN:
        print("[미전송]", text); return
    data = urllib.parse.urlencode({"chat_id": CHAT_ID, "text": text}).encode()
    urllib.request.urlopen(f"https://api.telegram.org/bot{TOKEN}/sendMessage", data, timeout=10)

def main():
    req = urllib.request.Request(RSS, headers={"User-Agent": "Mozilla/5.0"})
    try:
        root = ET.fromstring(urllib.request.urlopen(req, timeout=15).read())
    except Exception as e:      # DART가 잠깐 응답을 끊는 경우가 있음 → 다음 회차에 다시
        print("RSS 읽기 실패:", e); return
    seen = load_seen()
    for item in root.iter("item"):
        title = item.findtext("title", "")       # 예: (유가)동성제약 - 단일판매ㆍ공급계약체결
        link = item.findtext("link", "")
        m = re.match(r"\((.+?)\)(.+?) - (.+)", title)
        if not m or link in seen:
            continue
        market, company, report = m.groups()
        if company.strip() in WATCH:
            send(f"[공시] {company.strip()}\n{report.strip()}\n{link}")
        seen.add(link)
    json.dump(sorted(seen)[-2000:], open(SEEN_FILE, "w"))

if __name__ == "__main__":
    main()
```

## 실행 결과

`TG_TOKEN`을 넣지 않고 돌리면 보낼 내용을 화면에만 찍습니다. 12월 14일 밤에 돌린 결과입니다.

```
[미전송] [공시] KD
최대주주변경
https://dart.fss.or.kr/api/link.jsp?rcpNo=20261214901238
[미전송] [공시] 동성제약
[기재정정]단일판매ㆍ공급계약체결
https://dart.fss.or.kr/api/link.jsp?rcpNo=20261214801235
```

한 번 더 돌리면 아무것도 나오지 않습니다. 보낸 공시 링크를 `seen.json`에 저장해 두고 건너뛰기 때문입니다.

## 막히기 쉬운 부분 3가지

**1. 중복 알림**
RSS는 최근 50건을 계속 다시 보여 줍니다. 보낸 링크를 저장하지 않으면 5분마다 같은 공시가 또 옵니다. 위 코드는 링크(접수번호)를 기준으로 막습니다.

**2. DART가 잠깐 연결을 끊는 경우**
테스트하는 동안 DART 쪽에서 응답 없이 연결을 끊은 적이 있었습니다(`RemoteDisconnected`). 예외를 잡지 않으면 프로그램이 죽으니, 실패하면 이번 회차는 넘기고 다음 회차에 다시 읽도록 했습니다.

**3. 50건보다 많이 쌓이는 시간대**
장 마감 직후처럼 공시가 몰리면 5분 사이에 50건이 넘게 올라올 수 있습니다. 놓치면 안 되는 종목이라면 확인 간격을 줄이거나 OpenDART API(무료 인증키)로 회사별 공시 목록을 조회하는 쪽이 안전합니다.

## 5분마다 돌리기

리눅스 서버라면 crontab에 한 줄이면 됩니다.

```
*/5 * * * * cd /home/me/dart && TG_TOKEN=... TG_CHAT_ID=... python3 dart_alert.py
```

컴퓨터를 꺼도 돌아가야 하니 집 PC보다는 작은 서버나 예약 실행 서비스에 올리는 게 좋습니다.

## 뉴스 키워드도 같이 받으려면

구글 뉴스 검색 RSS(`https://news.google.com/rss/search?q=키워드&hl=ko&gl=KR&ceid=KR:ko`)도 구조가 같아서, URL과 거르는 조건만 바꾸면 같은 코드로 됩니다.

---

직접 서버를 운영하기 번거롭다면, 종목과 키워드만 알려 주시면 봇 설정부터 운영까지 대신 해 드립니다. 봇은 구매자 명의로 만들어 직접 갖고 계시면 됩니다. → [크몽: 주식 공시 뉴스 키워드 텔레그램 알림봇](https://kmong.com/gig/914755)

방법 비교와 자주 묻는 질문은 [DART 공시 알림 텔레그램으로 받기](https://yeogreenji.github.io/disclosure-alert/)에 정리해 두었습니다. 종목 추천이나 매매 조언은 하지 않습니다.
