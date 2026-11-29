document.addEventListener("DOMContentLoaded",()=>{
const $=id=>document.getElementById(id);let data={orders:[],customers:[],products:[],categories:[],sales:[],stats:{}};
const money=n=>new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:0}).format(n||0);
function notice(message,error=false){const el=$("notice");el.textContent=message;el.hidden=false;el.classList.toggle("error",error);setTimeout(()=>el.hidden=true,3200)}
async function api(url,options={}){const r=await fetch(url,{credentials:"same-origin",headers:{"Content-Type":"application/json",...(options.headers||{})},...options});const result=await r.json().catch(()=>({}));if(!r.ok)throw new Error(result.message||"Request failed");return result}
function showTab(name){document.querySelectorAll(".panel").forEach(p=>p.classList.toggle("active",p.id==="panel-"+name));document.querySelectorAll("#adminNav button").forEach(b=>b.classList.toggle("active",b.dataset.tab===name));$("pageTitle").textContent=({overview:"Overview",orders:"Customer orders",products:"Products",categories:"Categories",customers:"Customers",reports:"Sales reports"})[name]}
$("adminNav").addEventListener("click",e=>{const b=e.target.closest("[data-tab]");if(b)showTab(b.dataset.tab)});document.addEventListener("click",e=>{const b=e.target.closest("[data-jump]");if(b)showTab(b.dataset.jump)});
function renderStats(target,stats){$(target).innerHTML=[["Total revenue",money(stats.revenue)],["Orders",stats.orders],["Customers",stats.customers],["Products",stats.products],["Pending orders",stats.pending],["Orders today",stats.todayOrders]].slice(0,target==="statsGrid"?4:6).map(([a,b])=>`<article class="stat-card"><span>${a}</span><strong>${b}</strong><small>KARTZUKI store data</small></article>`).join("")}
function chart(target){const max=Math.max(1,...data.sales.map(x=>x.sales));$(target).innerHTML=data.sales.map(x=>`<div class="chart-column"><b>${money(x.sales).replace("NGN","₦")}</b><i style="height:${Math.max(3,x.sales/max*70)}%"></i><small>${x.day}</small></div>`).join("")}
function renderOrders(){const term=($("orderSearch")?.value||"").toLowerCase();const rows=data.orders.filter(o=>(o.id+o.customerName+o.email).toLowerCase().includes(term));$("ordersTable").innerHTML=rows.map(o=>`<tr><td><b>${o.id}</b><br><span class="muted">${o.items.length} item(s)</span></td><td>${o.customerName}<br><span class="muted">${o.email}</span></td><td>${new Date(o.createdAt).toLocaleDateString()}</td><td>${money(o.total)}</td><td>${o.status}</td><td><select class="status-select" data-order="${o.id}">${["Pending","Paid","Processing","Shipped","Delivered","Cancelled"].map(s=>`<option ${s===o.status?"selected":""}>${s}</option>`).join("")}</select></td></tr>`).join("")||'<tr><td colspan="6" class="empty-row">No orders yet.</td></tr>';
$("recentOrders").innerHTML=data.orders.slice(0,5).map(o=>`<div class="mini-order"><div><b>${o.id}</b><small>${o.customerName} · ${new Date(o.createdAt).toLocaleDateString()}</small></div><strong>${money(o.total)}</strong></div>`).join("")||'<p class="muted">Your latest orders will appear here.</p>';
$("reportOrders").innerHTML=data.orders.map(o=>`<tr><td>${o.id}</td><td>${o.customerName}</td><td>${new Date(o.createdAt).toLocaleDateString()}</td><td>${o.status}</td><td>${money(o.total)}</td></tr>`).join("")||'<tr><td colspan="5" class="empty-row">No sales recorded yet.</td></tr>'}
function renderProducts(){const cat=$("productCategory");cat.innerHTML=data.categories.map(c=>`<option>${c}</option>`).join("");$("productsTable").innerHTML=data.products.map(p=>`<tr><td><div class="product-name"><img src="${p.image}" alt=""><b>${p.name}</b></div></td><td>${p.category}</td><td>${money(p.price)}</td><td>${p.stock}</td><td><button class="text-button" data-edit="${p.id}">Edit</button> <button class="delete-button" data-delete-product="${p.id}">Delete</button></td></tr>`).join("")||'<tr><td colspan="5" class="empty-row">No products.</td></tr>'}
function renderCategories(){$("categoryList").innerHTML=data.categories.map(c=>`<div class="category-item"><b>${c}</b><button data-delete-category="${encodeURIComponent(c)}">Remove</button></div>`).join("")}
function renderCustomers(){const term=($("customerSearch")?.value||"").toLowerCase();$("customersTable").innerHTML=data.customers.filter(c=>(c.name+c.email).toLowerCase().includes(term)).map(c=>{const orders=data.orders.filter(o=>o.userId===c.id);return `<tr><td>${c.name}</td><td>${c.email}</td><td>${new Date(c.joined).toLocaleDateString()}</td><td>${orders.length}</td><td>${money(orders.filter(o=>o.status!=="Cancelled").reduce((n,o)=>n+o.total,0))}</td></tr>`}).join("")||'<tr><td colspan="5" class="empty-row">No customers found.</td></tr>'}
async function load(){try{data=await api("/api/admin/overview");renderStats("statsGrid",data.stats);renderStats("reportSummary",data.stats);chart("salesChart");chart("reportChart");renderOrders();renderProducts();renderCategories();renderCustomers()}catch(e){notice(e.message,true);if(e.message.includes("Admin"))location.href="signin.html"}}
$("ordersTable").addEventListener("change",async e=>{const s=e.target.closest("[data-order]");if(!s)return;try{await api("/api/admin/orders/"+s.dataset.order,{method:"PATCH",body:JSON.stringify({status:s.value})});notice("Order status updated.");await load()}catch(err){notice(err.message,true)}});
const imageInput=$("productImage"),imagePreview=$("imagePreview"),imagePreviewText=$("imagePreviewText");
function prepareProductImage(file){
return new Promise((resolve,reject)=>{
if(!file)return reject(new Error("Please choose a product photo."));
if(!["image/jpeg","image/png","image/webp"].includes(file.type))return reject(new Error("Choose a JPG, PNG or WEBP image."));
const reader=new FileReader();
reader.onload=()=>{
const picture=new Image();
picture.onload=()=>{
const maxSide=1000,scale=Math.min(1,maxSide/Math.max(picture.width,picture.height));
const canvas=document.createElement("canvas");
canvas.width=Math.max(1,Math.round(picture.width*scale));
canvas.height=Math.max(1,Math.round(picture.height*scale));
canvas.getContext("2d").drawImage(picture,0,0,canvas.width,canvas.height);
resolve(canvas.toDataURL("image/jpeg",0.78));
};
picture.onerror=()=>reject(new Error("This image could not be opened. Try another photo."));
picture.src=reader.result;
};
reader.onerror=()=>reject(new Error("Could not read that photo. Please try again."));
reader.readAsDataURL(file);
});
}
imageInput.addEventListener("change",()=>{
const file=imageInput.files[0];
if(!file){imagePreview.hidden=true;imagePreviewText.hidden=false;return;}
const previewUrl=URL.createObjectURL(file);
imagePreview.src=previewUrl;imagePreview.hidden=false;imagePreviewText.hidden=true;
});
$("productForm").addEventListener("submit",async e=>{
e.preventDefault();
const button=e.target.querySelector('button[type="submit"],button:not([type])');
if(button){button.disabled=true;button.textContent="Adding product...";}
try{
const form=new FormData(e.target);
const image=await prepareProductImage(imageInput.files[0]);
const body={name:form.get("name"),category:form.get("category"),price:form.get("price"),stock:form.get("stock"),tag:form.get("tag"),image};
await api("/api/admin/products",{method:"POST",body:JSON.stringify(body)});
e.target.reset();imagePreview.hidden=true;imagePreview.removeAttribute("src");imagePreviewText.hidden=false;
notice("Product added with its photo.");await load();
}catch(err){notice(err.message,true)}
finally{if(button){button.disabled=false;button.textContent="Add product";}}
});
$("productsTable").addEventListener("click",async e=>{const del=e.target.closest("[data-delete-product]"),edit=e.target.closest("[data-edit]");try{if(del){if(!confirm("Delete this product?"))return;await api("/api/admin/products/"+del.dataset.deleteProduct,{method:"DELETE"});notice("Product deleted.")}else if(edit){const product=data.products.find(p=>p.id===Number(edit.dataset.edit));const name=prompt("Product name",product.name);if(name===null)return;const price=prompt("Price in naira",product.price);if(price===null)return;const stock=prompt("Stock quantity",product.stock);if(stock===null)return;const category=prompt("Category",product.category);if(category===null)return;await api("/api/admin/products/"+product.id,{method:"PATCH",body:JSON.stringify({name,price,stock,category})});notice("Product updated.")}await load()}catch(err){notice(err.message,true)}});
$("categoryForm").addEventListener("submit",async e=>{e.preventDefault();try{await api("/api/admin/categories",{method:"POST",body:JSON.stringify({name:new FormData(e.target).get("name")})});e.target.reset();notice("Category added.");await load()}catch(err){notice(err.message,true)}});
$("categoryList").addEventListener("click",async e=>{const b=e.target.closest("[data-delete-category]");if(!b)return;if(!confirm("Remove this category? Existing products in it will remain in the catalogue."))return;try{await api("/api/admin/categories/"+b.dataset.deleteCategory,{method:"DELETE"});notice("Category removed.");await load()}catch(err){notice(err.message,true)}});
$("orderSearch").addEventListener("input",renderOrders);$("customerSearch").addEventListener("input",renderCustomers);
$("exportReport").addEventListener("click",()=>{const lines=[["Order ID","Customer","Email","Date","Status","Total (NGN)"],...data.orders.map(o=>[o.id,o.customerName,o.email,o.createdAt,o.status,o.total])];const csv=lines.map(row=>row.map(v=>'"'+String(v??"").replaceAll('"','""')+'"').join(",")).join("\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));const a=document.createElement("a");a.href=url;a.download="kartzuki-sales-report.csv";a.click();URL.revokeObjectURL(url)});
$("logoutButton").addEventListener("click",async()=>{await fetch("/api/auth/logout",{method:"POST",credentials:"same-origin"});localStorage.removeItem("kartzukiUser");location.href="signin.html"});load();
});
