document.addEventListener("DOMContentLoaded",function(){
let products=[
{id:1,name:"Wireless Headphones",category:"Electronics",price:38500,stock:8,tag:"POPULAR",image:"https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700&auto=format&fit=crop&q=80"},
{id:2,name:"Minimal Wristwatch",category:"Style",price:42000,stock:5,tag:"FEATURED",image:"https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700&auto=format&fit=crop&q=80"},
{id:3,name:"Modern Desk Lamp",category:"Home",price:27500,stock:7,tag:"HOME PICK",image:"https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=700&auto=format&fit=crop&q=80"},
{id:4,name:"Everyday Backpack",category:"Lifestyle",price:31500,stock:12,tag:"NEW",image:"https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=700&auto=format&fit=crop&q=80"},
{id:5,name:"Smart Fitness Watch",category:"Electronics",price:56000,stock:4,tag:"TRENDING",image:"https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700&auto=format&fit=crop&q=80"},
{id:6,name:"Classic Sunglasses",category:"Women",price:18500,stock:9,tag:"STYLE",image:"https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=700&auto=format&fit=crop&q=80"},
{id:7,name:"Ceramic Coffee Set",category:"Home",price:22000,stock:9,tag:"POPULAR",image:"https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=700&auto=format&fit=crop&q=80"},
{id:8,name:"Portable Speaker",category:"Electronics",price:29500,stock:6,tag:"NEW",image:"https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=700&auto=format&fit=crop&q=80"},
{id:9,name:"Men's Casual Sneakers",category:"Men",price:47500,stock:10,tag:"BEST SELLER",image:"https://images.unsplash.com/photo-1549298916-b41d501d3772?w=700&auto=format&fit=crop&q=80"},
{id:10,name:"Women's Everyday Bag",category:"Women",price:39500,stock:7,tag:"NEW",image:"https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=700&auto=format&fit=crop&q=80"},
{id:11,name:"Kids' Colourful Trainers",category:"Kids",price:24000,stock:8,tag:"KIDS PICK",image:"https://images.unsplash.com/photo-1514989940723-e8e51635b782?w=700&auto=format&fit=crop&q=80"},
{id:12,name:"Wireless Earbuds",category:"Electronics",price:26500,stock:15,tag:"POPULAR",image:"https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?w=700&auto=format&fit=crop&q=80"},
{id:13,name:"Men's Everyday Hoodie",category:"Men",price:28500,stock:11,tag:"COMFORT",image:"https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=700&auto=format&fit=crop&q=80"},
{id:14,name:"Women's Classic Trainers",category:"Women",price:44500,stock:5,tag:"TRENDING",image:"https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=700&auto=format&fit=crop&q=80"},
{id:15,name:"Kids' School Backpack",category:"Kids",price:19500,stock:13,tag:"SCHOOL ESSENTIAL",image:"https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=700&auto=format&fit=crop&q=80"},
{id:16,name:"Soft Living Cushion",category:"Lifestyle",price:12500,stock:14,tag:"HOME STYLE",image:"https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=700&auto=format&fit=crop&q=80"}];
const $=id=>document.getElementById(id);
const pageName=window.location.pathname.split("/").pop().toLowerCase();
const pageCategories={"shop.html":"All","men.html":"Men","women.html":"Women","kids.html":"Kids","electronics.html":"Electronics","home.html":"Home","style-category.html":"Style","lifestyle.html":"Lifestyle"};
const category=pageCategories[pageName]||document.body.dataset.category||"All";
const search=$("productSearch"),sort=$("sortProducts"),grid=$("productGrid"),cartItems=$("cartItems"),cartEmpty=$("cartEmpty"),cartSummary=$("cartSummary"),cart=JSON.parse(localStorage.getItem("kartzukiCart")||"[]"),user=JSON.parse(localStorage.getItem("kartzukiUser")||"null");
if(user&&(user.username||user.name)){$("accountGreeting").textContent="Hi, "+(user.username||user.name).split(" ")[0];$("storeAccountLink").href="orders.html";}
document.querySelectorAll(".category-strip a").forEach(a=>{if(a.dataset.page===category)a.classList.add("active");});$("catalogueTitle").textContent=category==="All"?"Just for you":category+" finds";$("storeYear").textContent=new Date().getFullYear();
function money(n){return new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:0}).format(n)}function toast(msg){let el=$("toastMessage");el.textContent=msg;el.classList.add("show");clearTimeout(window.kzToast);window.kzToast=setTimeout(()=>el.classList.remove("show"),2200)}
function normalizeCategory(value){return String(value||"").trim().toLowerCase().replace(/\s+/g," ")}
function render(){
let term=search.value.trim().toLowerCase().replace(/[\s-]+/g,"");
let wantedCategory=normalizeCategory(category);
let items=products.filter(p=>{
const name=String(p.name||"").toLowerCase();
const productCategory=normalizeCategory(p.category);
const extra=[p.brand,p.tag,p.description].map(value=>String(value||"").toLowerCase()).join(" ");
const searchableText=(name+" "+productCategory+" "+extra).replace(/[\s-]+/g,"");
const matchesSearch=!term||searchableText.includes(term);
const matchesCategory=wantedCategory==="all"||productCategory===wantedCategory;
return term ? matchesSearch : matchesCategory;
});
if(sort.value==="low-high")items.sort((a,b)=>Number(a.price||0)-Number(b.price||0));
else if(sort.value==="high-low")items.sort((a,b)=>Number(b.price||0)-Number(a.price||0));
else if(sort.value==="name")items.sort((a,b)=>String(a.name||"").localeCompare(String(b.name||"")));
grid.innerHTML="";
$("emptyProducts").hidden=items.length>0;
items.forEach(p=>{
let card=document.createElement("article");
card.className="product-card";
card.innerHTML=`<div class="product-image-wrap"><img class="product-image" src="${p.image||""}" alt="${p.name||"Product"}" loading="lazy"><span class="product-tag">${p.tag||"NEW"}</span><button class="quick-add" type="button" data-add="${p.id}" aria-label="Add ${p.name||"product"} to cart">+</button></div><div class="product-info"><span class="product-category">${p.category||"General"}</span><h3>${p.name||"Unnamed product"}</h3><div class="product-bottom"><strong class="product-price">${money(Number(p.price)||0)}</strong><button class="add-cart-button" type="button" data-add="${p.id}">Add to cart</button></div></div>`;
grid.appendChild(card);
});
}
search.addEventListener("input",render);sort.addEventListener("change",render);function save(){localStorage.setItem("kartzukiCart",JSON.stringify(cart))}
function update(){cartItems.innerHTML="";let count=0,total=0;cart.forEach(item=>{let p=products.find(x=>x.id===item.id);if(!p)return;count+=item.quantity;total+=p.price*item.quantity;let row=document.createElement("div");row.className="cart-row";row.innerHTML=`<img src="${p.image}" alt="${p.name}"><div><h3>${p.name}</h3><p>${money(p.price)}</p><div class="cart-quantity"><button data-action="decrease" data-id="${p.id}">−</button><span>${item.quantity}</span><button data-action="increase" data-id="${p.id}">+</button></div></div><button class="cart-remove" data-action="remove" data-id="${p.id}" aria-label="Remove item">×</button>`;cartItems.appendChild(row)});$("cartCount").textContent=count;$("drawerItemCount").textContent="("+count+")";$("cartSubtotal").textContent=money(total);cartEmpty.style.display=count?"none":"block";cartSummary.style.display=count?"block":"none";save()}
grid.addEventListener("click",e=>{let b=e.target.closest("[data-add]");if(!b)return;let id=Number(b.dataset.add),p=products.find(x=>x.id===id),found=cart.find(x=>x.id===id);if(found){if(found.quantity>=p.stock){toast("No more stock is available.");return}found.quantity++}else cart.push({id,quantity:1});update();toast(p.name+" added to your cart.")});
cartItems.addEventListener("click",e=>{let b=e.target.closest("[data-action]");if(!b)return;let id=Number(b.dataset.id),item=cart.find(x=>x.id===id),p=products.find(x=>x.id===id);if(!item)return;if(b.dataset.action==="increase"&&item.quantity<p.stock)item.quantity++;else if(b.dataset.action==="decrease"){item.quantity--;if(item.quantity<1)cart.splice(cart.indexOf(item),1)}else if(b.dataset.action==="remove")cart.splice(cart.indexOf(item),1);update()});
function openCart(){$("cartDrawer").classList.add("open");$("drawerBackdrop").classList.add("open");$("cartDrawer").setAttribute("aria-hidden","false");document.body.style.overflow="hidden"}function closeCart(){$("cartDrawer").classList.remove("open");$("drawerBackdrop").classList.remove("open");$("cartDrawer").setAttribute("aria-hidden","true");document.body.style.overflow=""}$("cartOpenButton").addEventListener("click",openCart);$("cartCloseButton").addEventListener("click",closeCart);$("drawerBackdrop").addEventListener("click",closeCart);document.addEventListener("keydown",e=>{if(e.key==="Escape")closeCart()});function closeCheckout(){$("checkoutBackdrop").classList.remove("open")}$("checkoutButton").addEventListener("click",()=>{if(!cart.length){toast("Your cart is empty.");return}$("checkoutBackdrop").classList.add("open")});$("checkoutClose").addEventListener("click",closeCheckout);$("checkoutBackdrop").addEventListener("click",e=>{if(e.target.id==="checkoutBackdrop")closeCheckout()});$("checkoutForm").addEventListener("submit",async e=>{e.preventDefault();const fields=Object.fromEntries(new FormData(e.target));const button=$("placeOrderButton");button.disabled=true;button.textContent="Placing order...";try{const response=await fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({...fields,items:cart})});const result=await response.json();if(!response.ok)throw new Error(result.message||"Unable to place order.");cart.splice(0,cart.length);update();closeCheckout();closeCart();toast("Order "+result.order.id+" placed!");setTimeout(()=>location.href="orders.html",900)}catch(error){toast(error.message)}finally{button.disabled=false;button.textContent="Place order →"}});

$("storeMenuToggle").addEventListener("click",()=>{let open=$("storeNav").classList.toggle("open");$("storeMenuToggle").setAttribute("aria-expanded",String(open))});fetch("/api/products").then(r=>r.json()).then(data=>{if(Array.isArray(data.products)&&data.products.length)products=data.products.filter(p=>p&&p.id!==undefined);update();render()}).catch(()=>{update();render()});});