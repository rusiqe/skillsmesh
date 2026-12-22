const pages={overview:"Overview",portfolio:"Domain portfolios",lab:"DNS change review",resolver:"Resolver comparison",discover:"Skill registry",assistant:"Agent assistant",integrations:"Integrations"};
function route(){
 const hash=location.hash.slice(1);const page=hash==="lineage"||hash==="evidence"?"discover":Object.hasOwn(pages,hash)?hash:"overview";
 for(const n of document.querySelectorAll(".page"))n.hidden=n.id!==(page==="discover"?"skills-page":page);
 document.querySelector("#page-title").textContent=pages[page];
 for(const link of document.querySelectorAll("[data-page]")){const selected=link.dataset.page===page;link.classList.toggle("active",selected);if(selected)link.setAttribute("aria-current","page");else link.removeAttribute("aria-current")}
 if(hash==="evidence")requestAnimationFrame(()=>document.querySelector("#evidence")?.scrollIntoView());
 else window.scrollTo(0,0);
}
window.addEventListener("hashchange",route);route();
