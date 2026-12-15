창업 지원사업 공고는 모집 기간이 짧은 경우가 많습니다. K-Startup에는 모집 중인 공고만 100건 넘게 올라와 있어서, 매일 들어가 훑지 않으면 내게 맞는 공고를 마감 직전에야 보게 됩니다. 공식 RSS와 파이썬 표준 라이브러리만으로 **원하는 키워드가 들어간 새 공고만** 텔레그램으로 받는 봇을 만들어 봤습니다.

## 데이터: K-Startup 공식 RSS

K-Startup 사업공고 화면의 RSS 버튼이 안내하는 주소입니다.

```
https://www.k-startup.go.kr/web/contents/rss/bizpbanc-ongoing.do
```

12월 15일에 받아 보니 `item`이 114개였고, 항목마다 제목과 `...?schM=view&id=179999` 같은 링크가 들어 있었습니다. 링크의 `id`가 공고 번호라서 중복 판단에 그대로 쓸 수 있습니다.

주의할 점이 두 가지 있습니다.

- 목록이 날짜순이 아닙니다. 2024년 공고가 위에 섞여 있어서 "맨 위 몇 개만 보기"는 안 되고, 본 적 있는 번호를 저장해 두는 방식이어야 합니다.
- 제목에 `&#40;` 같은 문자 참조가 남아 있는 경우가 있어 `html.unescape`로 한 번 더 풀어 줍니다.

## 동작 방식

1. RSS를 읽어 (공고 번호, 제목, 링크)를 꺼냅니다.
2. **첫 실행**에서는 기존 공고 번호를 저장만 합니다. 안 그러면 100건이 한꺼번에 옵니다.
3. 다음 실행부터 처음 보는 번호 중 제목에 `INCLUDE` 단어가 있고 `EXCLUDE` 단어가 없는 것만 보냅니다.
4. 사이트 점검이나 연결 끊김이면 이번 회차는 건너뛰고 다음에 다시 시도합니다.

## 전체 코드

```python
"""K-Startup 모집중 공고 RSS -> 텔레그램 알림 (표준 라이브러리만 사용)."""
import html, json, os, re, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

RSS_URL = os.environ.get("RSS_URL", "https://www.k-startup.go.kr/web/contents/rss/bizpbanc-ongoing.do")
TOKEN = os.environ.get("BOT_TOKEN", "")
CHAT_ID = os.environ.get("CHAT_ID", "")
INCLUDE = [w for w in os.environ.get("INCLUDE", "예비창업,초기창업,바우처,AI").split(",") if w]
EXCLUDE = [w for w in os.environ.get("EXCLUDE", "마감,결과").split(",") if w]
SEEN_FILE = os.environ.get("SEEN_FILE", "seen_kstartup.json")


def fetch_items():
    req = urllib.request.Request(RSS_URL, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=20) as r:
        root = ET.fromstring(r.read())
    for it in root.iter("item"):
        title = html.unescape((it.findtext("title") or "").strip())
        link = (it.findtext("link") or "").strip()
        m = re.search(r"id=(\d+)", link)
        if m:
            yield m.group(1), title, link.replace("http://", "https://")


def wanted(title):
    if any(w in title for w in EXCLUDE):
        return False
    return not INCLUDE or any(w in title for w in INCLUDE)


def send(text):
    if not TOKEN:
        print("[보낼 메시지]", text)
        return
    data = urllib.parse.urlencode({"chat_id": CHAT_ID, "text": text}).encode()
    urllib.request.urlopen(f"https://api.telegram.org/bot{TOKEN}/sendMessage", data, timeout=10)


def main():
    first_run = not os.path.exists(SEEN_FILE)
    seen = set() if first_run else set(json.load(open(SEEN_FILE)))
    try:
        items = list(fetch_items())
    except Exception as e:  # 사이트 점검·연결 끊김: 다음 실행 때 다시 시도
        print("가져오기 실패:", e)
        return
    sent = 0
    for pid, title, link in items:
        if pid in seen:
            continue
        seen.add(pid)
        if not first_run and wanted(title):
            send(f"[새 지원사업 공고]\n{title}\n{link}")
            sent += 1
    json.dump(sorted(seen), open(SEEN_FILE, "w"))
    print(f"공고 {len(items)}건, 새로 보낸 알림 {sent}건" + (" (첫 실행: 기존 공고는 저장만)" if first_run else ""))


if __name__ == "__main__":
    main()
```

토큰 없이 실행하면 보낼 메시지를 화면에 출력만 하므로, 먼저 그렇게 돌려 보고 키워드를 조정하면 됩니다.

```bash
INCLUDE="예비창업,바우처,AI" EXCLUDE="결과" python kstartup_alert.py
```

## 테스트한 방법

실제 RSS를 저장한 뒤, 키워드에 걸리는 공고 3건을 지운 파일로 첫 실행을 하고 원래 파일로 두 번째 실행을 했습니다. 지운 3건만 알림으로 나왔고, 세 번째 실행에서는 0건이었습니다. 실제 주소로 첫 실행도 해서 114건이 저장만 되는 것까지 확인했습니다.

## 돌리는 곳

공고는 하루에 몇 건씩 올라오므로 30분~1시간 간격이면 충분합니다. 서버가 없다면 GitHub Actions 예약 실행에 올리고 `seen_kstartup.json`을 캐시나 커밋으로 유지하는 방법이 있습니다.

---

기업마당이나 지자체 공고 게시판까지 한 대화방으로 모으고 싶거나 서버 운영이 번거롭다면, 공고 사이트 주소와 키워드만 보내 주시면 설정부터 첫 달 운영까지 대신 해 드립니다. 사이트별 가능 여부는 주문 전에 먼저 확인해 드립니다. → [크몽: 사이트 새글·재고·가격 텔레그램 알림봇](https://kmong.com/gig/894048)

방법별 비교는 [정부지원사업 공고 알림 텔레그램으로 받기](https://yeogreenji.github.io/startup-grant-alert/)에 정리했습니다.
