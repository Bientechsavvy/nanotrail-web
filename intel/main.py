"""Nanotrail intelligence service. It never opens a submitted link."""
import asyncio, hashlib, json, os, re, socket
from datetime import datetime, timezone
from urllib.parse import urlsplit
import httpx, tldextract
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

app = FastAPI()
extract = tldextract.TLDExtract(suffix_list_urls=())
RPC = os.getenv("ETH_RPC_URL", "https://ethereum-rpc.publicnode.com")

class Query(BaseModel):
    value: str = Field(min_length=4, max_length=2000)

def finding(title, meaning, source, level="info", checked=True):
    return dict(title=title, meaning=meaning, source=source, level=level, checked=checked)

def missed(name):
    return finding(f"{name}: not checked", "We could not ask this source, so it tells us nothing either way.", name, checked=False)

async def domain_age(c, domain):
    try:
        r = await c.get(f"https://rdap.org/domain/{domain}")
        r.raise_for_status()
        when = next(e["eventDate"] for e in r.json()["events"] if e["eventAction"] == "registration")
        days = (datetime.now(timezone.utc) - datetime.fromisoformat(when.replace("Z", "+00:00"))).days
        return finding(f"{domain} was registered {days} days ago",
            "Scam websites are often very new. Be careful." if days < 90 else "The name is not new, but old websites can still be misused.",
            "RDAP registration record", "caution" if days < 90 else "info")
    except Exception:
        return missed("Domain registration record")

async def dns(host):
    try:
        rows = await asyncio.wait_for(asyncio.get_running_loop().getaddrinfo(host, None), 5)
        ips = sorted({r[4][0] for r in rows})[:4]
        return finding("The website name points to a server", "Server address: " + ", ".join(ips) + ". This alone does not show if it is honest.", "DNS")
    except Exception:
        return missed("DNS")

async def urlhaus(c, url):
    key = os.getenv("URLHAUS_AUTH_KEY")
    if not key: return missed("URLhaus")
    try:
        r = await c.post("https://urlhaus-api.abuse.ch/v1/url/", data={"url": url}, headers={"Auth-Key": key})
        r.raise_for_status()
        status = r.json()["query_status"]
        if status == "ok": return finding("Listed as a malware link", "Security researchers have reported this link for spreading harmful software.", "URLhaus", "danger")
        if status == "no_results": return finding("Not on the URLhaus list", "No report there. New scams may not be listed yet.", "URLhaus")
    except Exception:
        pass
    return missed("URLhaus")

async def safe_browsing(c, url):
    key = os.getenv("SAFE_BROWSING_KEY")
    if not key: return missed("Google Safe Browsing")
    body = {"client": {"clientId": "nanotrail", "clientVersion": "0.2"}, "threatInfo": {
        "threatTypes": ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE"], "platformTypes": ["ANY_PLATFORM"],
        "threatEntryTypes": ["URL"], "threatEntries": [{"url": url}]}}
    try:
        r = await c.post("https://safebrowsing.googleapis.com/v4/threatMatches:find", params={"key": key}, json=body)
        r.raise_for_status()
        if r.json().get("matches"): return finding("Google warns about this link", "It is reported as trying to trick people or harm devices.", "Google Safe Browsing", "danger")
        return finding("No Google warning", "No report there. This is not proof of safety.", "Google Safe Browsing")
    except Exception:
        return missed("Google Safe Browsing")

def address_signs(url, raw):
    host, out = url.hostname, []
    add = lambda t, m: out.append(finding(t, m, "Address text", "caution"))
    if raw.lower().startswith("http://"): add("The connection is not encrypted", "Others on the network could read or change what you send.")
    if re.fullmatch(r"[\d.]+", host): add("Numbers instead of a name", "Real organisations normally use a name, not a string of numbers.")
    if "xn--" in host or not host.isascii(): add("Look-alike letters possible", "Some letters can imitate others, so a fake name may look real.")
    if url.username: add("Misleading @ sign", "The real destination is what comes after the @ sign.")
    if host.count(".") > 3: add("Very long website name", "The important part may be hidden at the end.")
    return out

async def check_link(c, value):
    full = value if "://" in value else "https://" + value
    url = urlsplit(full)
    if url.scheme not in ("http", "https") or not url.hostname or "." not in url.hostname or any(x.isspace() for x in value):
        raise HTTPException(422, "Not a web link")
    ext = extract(url.hostname)
    domain = f"{ext.domain}.{ext.suffix}" if ext.suffix else None
    tasks = [dns(url.hostname), urlhaus(c, full), safe_browsing(c, full)]
    if domain: tasks.append(domain_age(c, domain))
    return address_signs(url, value) + list(await asyncio.gather(*tasks))

async def check_wallet(c, addr):
    out = []
    try:
        r = await c.post(RPC, json={"jsonrpc": "2.0", "id": 1, "method": "eth_getBalance", "params": [addr, "latest"]})
        eth = int(r.json()["result"], 16) / 1e18
        out.append(finding(f"Balance: {eth:.6f} ETH", "This is what the address holds on Ethereum now. It does not show who owns it.", "Ethereum RPC"))
    except Exception:
        out.append(missed("Ethereum balance"))
    key = os.getenv("ETHERSCAN_API_KEY")
    try:
        assert key
        r = await c.get("https://api.etherscan.io/v2/api", params=dict(chainid=1, module="account", action="txlist", address=addr, page=1, offset=5, sort="desc", apikey=key))
        data = r.json()
        assert data["status"] == "1" or data["message"] == "No transactions found"
        for t in data["result"]:
            way = "Sent" if t["from"].lower() == addr.lower() else "Received"
            day = datetime.fromtimestamp(int(t["timeStamp"]), timezone.utc).date()
            failed = " (failed)" if t.get("isError") == "1" else ""
            out.append(finding(f"{way} {int(t['value']) / 1e18:.6f} ETH on {day}{failed}", f"Verify it yourself: https://etherscan.io/tx/{t['hash']}", "Etherscan"))
        if not data["result"]: out.append(finding("No transactions found", "Etherscan lists no normal transactions.", "Etherscan"))
    except Exception:
        out.append(missed("Transaction history"))
    return out

@app.get("/health")
def health(): return {"ok": True}

@app.post("/check")
async def check(q: Query, x_internal_key: str = Header("")):
    if x_internal_key != os.getenv("INTERNAL_KEY"): raise HTTPException(401)
    value = q.value.strip()
    wallet = bool(re.fullmatch(r"0x[0-9a-fA-F]{40}", value))
    async with httpx.AsyncClient(timeout=8, follow_redirects=True) as c:
        findings = await (check_wallet if wallet else check_link)(c, value)
    levels = {f["level"] for f in findings}
    if wallet:
        level, status, summary = "unknown", "Public wallet activity", "These are public records. They do not prove who owns the address or whether it is honest."
        advice = ["Do not send money just because an address has a balance or history.", "Confirm the address with the recipient through a channel you already trust."]
    elif "danger" in levels:
        level, status, summary = "danger", "Do not open this link", "At least one security source reports it as harmful."
        advice = ["Do not click it or enter any details.", "If you already entered a password, change it now on the real website.", "Warn the person who sent it by another channel."]
    elif "caution" in levels:
        level, status, summary = "caution", "Be careful", "We found warning signs. They do not prove it is a scam."
        advice = ["Do not enter passwords or payment details.", "Go to the organisation's website by typing its usual address yourself."]
    else:
        level, status, summary = "unknown", "No known threat found", "This does not mean the link is safe. Some sources may not have been checked."
        advice = ["If you were not expecting this link, ask the sender before opening it."]
    time = datetime.now(timezone.utc).isoformat()
    body = dict(kind="Wallet" if wallet else "Link", value=value, time=time, level=level, status=status, summary=summary, advice=advice, findings=findings)
    digest = hashlib.sha256(json.dumps(body, sort_keys=True).encode()).hexdigest()
    return {**body, "hash": digest, "ref": f"NT-{time[:10].replace('-', '')}-{digest[:6].upper()}"}
