import importlib.util, pathlib, os, unittest, json
from unittest.mock import patch
spec=importlib.util.spec_from_file_location("provider_import",pathlib.Path(__file__).parents[1]/"scripts/provider-import.py")
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
class TestAdapters(unittest.TestCase):
    @patch.dict(os.environ,{"NAMECHEAP_API_USER":"fake","NAMECHEAP_API_KEY":"fake","NAMECHEAP_USERNAME":"fake","NAMECHEAP_CLIENT_IP":"192.0.2.1"})
    def test_namecheap(self):
        def fake(url,params):
            self.assertEqual(params["Command"],"namecheap.domains.getList")
            return b'<ApiResponse xmlns="http://api.namecheap.com/xml.response" Status="OK"><CommandResponse><DomainGetListResult><Domain Name="atlas.example" Expires="01/03/2027" IsLocked="true" AutoRenew="false"/></DomainGetListResult><Paging><TotalItems>1</TotalItems><CurrentPage>1</CurrentPage><PageSize>100</PageSize></Paging></CommandResponse></ApiResponse>'
        self.assertEqual(mod.namecheap("demo",fake)[0]["expires"],"2027-01-03")
    @patch.dict(os.environ,{"CLOUDFLARE_API_TOKEN":"fake"})
    def test_cloudflare(self):
        def fake(url,params,headers):
            self.assertEqual(headers["Authorization"],"Bearer fake")
            return json.dumps({"success":True,"result":[{"name":"atlas.example","id":"a"*32}],"result_info":{"total_pages":1}}).encode()
        self.assertEqual(mod.cloudflare("demo",fake)[0]["zoneId"],"a"*32)
    @patch.dict(os.environ,{"SEDO_PARTNER_ID":"1","SEDO_SIGN_KEY":"fake","SEDO_USERNAME":"fake","SEDO_PASSWORD":"fake"})
    def test_sedo(self):
        def fake(url,params,post):
            self.assertTrue(post)
            return b'<SEDODOMAINLIST ver="1.0"><item><domain>atlas.example</domain><forsale>1</forsale><price>1500.00</price><currency>1</currency></item></SEDODOMAINLIST>'
        self.assertEqual(mod.sedo("demo",fake)[0]["currency"],"USD")
    def test_reject_xml_entities(self):
        with self.assertRaises(ValueError):mod.xml(b'<!DOCTYPE foo [<!ENTITY x "test">]><foo>&x;</foo>')
if __name__=="__main__":unittest.main()
