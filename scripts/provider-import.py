#!/usr/bin/env python3
"""Read-only portfolio ingestion. Credentials are environment-only; never printed."""
import argparse, datetime, json, os, sys, urllib.parse, urllib.request, xml.etree.ElementTree as ET

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def request(url, params=None, headers=None, post=False):
    data = urllib.parse.urlencode(params or {}).encode()
    if not post and data:
        url += "?" + data.decode()
    try:
        req = urllib.request.Request(url, data=data if post else None, headers=headers or {}, method="POST" if post else "GET")
        with urllib.request.build_opener(NoRedirect).open(req, timeout=20) as res:
            payload = res.read(8_000_001)
        if len(payload) > 8_000_000:
            raise ValueError("Response exceeds size limit")
        return payload
    except Exception:
        raise RuntimeError("Provider request failed; check connectivity, credentials and API access") from None

def env(*names):
    values = [os.environ.get(n) for n in names]
    if not all(values):
        raise ValueError("Set required environment variables: " + ", ".join(names))
    return dict(zip(names, values))

def xml(data):
    if b"<!DOCTYPE" in data.upper() or b"<!ENTITY" in data.upper():
        raise ValueError("Unexpected XML declaration")
    return ET.fromstring(data)

def boolean(s):
    if str(s).lower() not in ("true", "false"):
        raise ValueError("Unexpected boolean field")
    return str(s).lower() == "true"

def namecheap(account, call=request):
    e=env("NAMECHEAP_API_USER","NAMECHEAP_API_KEY","NAMECHEAP_USERNAME","NAMECHEAP_CLIENT_IP")
    out=[]
    for page in range(1, 501):
        root=xml(call("https://api.namecheap.com/xml.response", {"ApiUser":e["NAMECHEAP_API_USER"],"ApiKey":e["NAMECHEAP_API_KEY"],"UserName":e["NAMECHEAP_USERNAME"],"ClientIp":e["NAMECHEAP_CLIENT_IP"],"Command":"namecheap.domains.getList","PageSize":100,"Page":page}))
        if root.get("Status")!="OK":
            raise ValueError("Namecheap returned an API error")
        for d in root.findall(".//{*}DomainGetListResult/{*}Domain"):
            a=d.attrib
            out.append({"domain":a["Name"],"source":"namecheap","account":account,"expires":datetime.datetime.strptime(a["Expires"],"%m/%d/%Y").date().isoformat(),"locked":boolean(a["IsLocked"]),"autoRenew":boolean(a["AutoRenew"])})
        total=int(root.findtext(".//{*}Paging/{*}TotalItems"))
        size=int(root.findtext(".//{*}Paging/{*}PageSize"))
        if int(root.findtext(".//{*}Paging/{*}CurrentPage"))!=page or size<1:
            raise ValueError("Unexpected Namecheap pagination")
        if len(out)>=total:
            if len(out)!=total: raise ValueError("Namecheap total changed during import")
            return out
    raise ValueError("Namecheap pagination limit reached")

def cloudflare(account, call=request):
    e=env("CLOUDFLARE_API_TOKEN")
    out=[]
    for page in range(1,501):
        data=json.loads(call("https://api.cloudflare.com/client/v4/zones",{"page":page,"per_page":50},headers={"Authorization":"Bearer "+e["CLOUDFLARE_API_TOKEN"]}))
        if data.get("success") is not True: raise ValueError("Cloudflare rejected the request")
        out.extend({"domain":z["name"],"source":"cloudflare","account":account,"zoneId":z["id"]} for z in data["result"])
        if page>=data["result_info"]["total_pages"]: return out
    raise ValueError("Cloudflare pagination limit reached")

def sedo(account, call=request):
    e=env("SEDO_PARTNER_ID","SEDO_SIGN_KEY","SEDO_USERNAME","SEDO_PASSWORD")
    out=[]
    for page in range(500):
        root=xml(call("https://api.sedo.com/api/v1/DomainList",{"partnerid":e["SEDO_PARTNER_ID"],"signkey":e["SEDO_SIGN_KEY"],"username":e["SEDO_USERNAME"],"password":e["SEDO_PASSWORD"],"output_method":"xml","startfrom":page*100,"results":100,"orderby":0},post=True))
        if root.tag!="SEDODOMAINLIST": raise ValueError("Sedo returned an API error")
        items=root.findall("item")
        for d in items:
            c=d.findtext("currency")
            sale=d.findtext("forsale")
            if c not in ("0","1","2") or sale not in ("0","1"): raise ValueError("Unexpected Sedo listing data")
            out.append({"domain":d.findtext("domain"),"source":"sedo","account":account,"listed":sale=="1","price":float(d.findtext("price")),"currency":{"0":"EUR","1":"USD","2":"GBP"}[c]})
        if len(items)<100: return out
    raise ValueError("Sedo pagination limit reached")

def cloudflare_records(zone, call=request):
    if len(zone)!=32 or any(c not in "0123456789abcdefABCDEF" for c in zone): raise ValueError("Invalid zone ID")
    e=env("CLOUDFLARE_API_TOKEN")
    out=[]
    for page in range(1,501):
        data=json.loads(call("https://api.cloudflare.com/client/v4/zones/"+zone+"/dns_records",{"page":page,"per_page":100},headers={"Authorization":"Bearer "+e["CLOUDFLARE_API_TOKEN"]}))
        if data.get("success") is not True: raise ValueError("Cloudflare rejected the request")
        # Preserve provider-specific fields and automatic TTL sentinel; not a normalized zone file.
        out.extend({k:r[k] for k in ("id","name","type","content","ttl","proxied","priority","data") if k in r} for r in data["result"])
        if page>=data["result_info"]["total_pages"]: return {"zoneId":zone,"rawRecords":out,"scope":"Raw Cloudflare records; normalize explicit TTL and structured RDATA before planning"}
    raise ValueError("Cloudflare pagination limit reached")

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("provider",choices=["namecheap","cloudflare","sedo","cloudflare-records"])
    parser.add_argument("--account",default="default")
    parser.add_argument("--zone-id")
    a=parser.parse_args()
    if not a.account or len(a.account)>60 or not all(c.isascii() and (c.isalnum() or c in "_-") for c in a.account): raise ValueError("Invalid account alias")
    if a.provider=="cloudflare-records": result=cloudflare_records(a.zone_id or "")
    else: result={"namecheap":namecheap,"cloudflare":cloudflare,"sedo":sedo}[a.provider](a.account)
    print(json.dumps(result,indent=2,allow_nan=False))

if __name__=="__main__":
    try: main()
    except Exception:
        # Never output provider URLs, response body, tokens or passwords.
        print("Import failed. Verify required environment variables, API permissions, response format and connectivity.",file=sys.stderr)
        sys.exit(2)
