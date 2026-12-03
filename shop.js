document.addEventListener("DOMContentLoaded",function(){
let products=[];
const $=id=>document.getElementById(id);
const pageName=location.pathname.split("/").pop().toLowerCase();
const pageCategories={"shop.html":"All","men.html":"Men","women.html":"Women","kids.html":"Kids","electronics.html":"Electronics","home.html":"Home","style-category.html":"Style","lifestyle.html":"Lifestyle"};
const requestedCategory=new URLSearchParams(location.search).get("category");
const category=(pageName==="shop.html"&&requestedCategory)?requestedCategory:(pageCategories[pageName]||document.body.dataset.category||"All");
const builtInCategories=["Men","Women","Kids","Electronics","Home","Style","Lifestyle"];
let storeCategories=[...builtInCategories];
const search=$("productSearch"),sort=$("sortProducts"),grid=$("productGrid"),cartItems=$("cartItems"),cartEmpty=$("cartEmpty"),cartSummary=$("cartSummary");
const cart=JSON.parse(localStorage.getItem("kartzukiCart")||"[]"),user=JSON.parse(localStorage.getItem("kartzukiUser")||"null");
let wishlist=JSON.parse(localStorage.getItem("kartzukiWishlist")||"[]");
let recentlyViewed=JSON.parse(localStorage.getItem("kartzukiRecentlyViewed")||"[]");
let appliedCoupon=null;
const escapeHTML=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
function money(n){return new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:0}).format(Number(n)||0)}
function toast(msg){const el=$("toastMessage");el.textContent=msg;el.classList.add("show");clearTimeout(window.kzToast);window.kzToast=setTimeout(()=>el.classList.remove("show"),2600)}
function normalizeCategory(value){
  if(value && typeof value==="object") value=value.name||value.title||value.label||value.category||"";
  return String(value||"").toLowerCase().replace(/&/g," and ").replace(/[’'`]/g,"").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
}
function canonicalStoreCategory(value){
  const clean=normalizeCategory(value);
  if(!clean)return "";
  // A saved custom category must take priority over built-in aliases (e.g. Travel -> Lifestyle).
  const exactCategory=storeCategories.find(name=>normalizeCategory(name)===clean);
  if(exactCategory)return clean;
  const rules=[
    ["men",/^(men|mens|man|male)(\s|$)|\b(menswear|men clothing|mens clothing|men fashion|mens fashion)\b/],
    ["women",/^(women|womens|woman|female|ladies|lady)(\s|$)|\b(womenswear|women clothing|womens clothing|women fashion|womens fashion)\b/],
    ["kids",/^(kids|kid|children|child|boys|girls)(\s|$)|\b(kidswear|childrens clothing|kids clothing)\b/],
    ["electronics",/^(electronics|electronic|gadgets|tech|technology|devices)(\s|$)/],
    ["home",/^(home|household|homeware|home decor|furniture|kitchen)(\s|$)/],
    ["style",/^(style|accessories|fashion accessories|watches|jewellery|jewelry|sunglasses)(\s|$)/],
    ["lifestyle",/^(lifestyle|travel|bags|sports|fitness)(\s|$)/]
  ];
  for(const [label,pattern] of rules)if(pattern.test(clean))return label;
  return clean;
}
function categoryMatchesProduct(product,wanted){
  const categoryValues=[product.category,product.categoryName,product.category_name,product.productCategory,product.type,product.department];
  if(product.category&&typeof product.category==="object")categoryValues.push(product.category.name,product.category.title,product.category.label);
  return categoryValues.some(value=>canonicalStoreCategory(value)===canonicalStoreCategory(wanted));
}
function saveLocal(){localStorage.setItem("kartzukiWishlist",JSON.stringify(wishlist));localStorage.setItem("kartzukiRecentlyViewed",JSON.stringify(recentlyViewed))}
if(user&&(user.username||user.name)){
  $("accountGreeting").textContent="Hi, "+(user.username||user.name).split(" ")[0];
  $("storeAccountLink").href="orders.html";
  const signOutButton=document.createElement("button");
  signOutButton.type="button";
  signOutButton.className="account-signout-button";
  signOutButton.innerHTML='<span aria-hidden="true">↪</span><span class="signout-label">Sign out</span>';
  signOutButton.setAttribute("aria-label","Sign out of your KARTZUKI account");
  signOutButton.title="Sign out";
  $("storeAccountLink").after(signOutButton);
  signOutButton.addEventListener("click",async()=>{
    signOutButton.disabled=true;
    signOutButton.classList.add("signing-out");
    try{
      const response=await fetch("/api/auth/logout",{method:"POST",credentials:"same-origin"});
      if(!response.ok)throw new Error("Sign out failed. Please try again.");
      localStorage.removeItem("kartzukiUser");
      location.href="signin.html";
    }catch(error){
      signOutButton.disabled=false;
      signOutButton.classList.remove("signing-out");
      toast(error.message||"Could not sign out. Please try again.");
    }
  });
}
document.querySelectorAll(".category-strip a").forEach(a=>{if(a.dataset.page===category)a.classList.add("active")});$("catalogueTitle").textContent=category==="All"?"Just for you":category+" finds";$("storeYear").textContent=new Date().getFullYear();
// Add customer feature controls without changing the existing category page layouts.
const toolbar=document.createElement("div");toolbar.className="customer-tools";toolbar.innerHTML='<button type="button" id="wishlistToggle" class="feature-chip">♡ Wishlist <span id="wishlistCount">0</span></button><button type="button" id="showAllProducts" class="feature-chip active">All products</button>';
$("productGrid").parentElement.insertBefore(toolbar,$("productGrid"));
const extra=document.createElement("div");extra.innerHTML='<section class="discovery-section" id="recentSection"><div class="discovery-heading"><div><span class="products-kicker">PICK UP WHERE YOU LEFT OFF</span><h2>Recently viewed</h2></div></div><div class="discovery-grid" id="recentGrid"></div></section><section class="discovery-section" id="recommendSection"><div class="discovery-heading"><div><span class="products-kicker">A LITTLE INSPIRATION</span><h2>Recommended for you</h2></div></div><div class="discovery-grid" id="recommendGrid"></div></section>';
$("productsSection")?.after(extra);
if(!$("productsSection")){const section=$("productGrid").closest(".products-section");section.after(extra)}
// Product quick view and review dialog.
const modal=document.createElement("div");modal.className="product-modal-backdrop";modal.id="productModal";modal.innerHTML='<section class="product-modal" role="dialog" aria-modal="true" aria-label="Product details"><button class="modal-close" id="productModalClose" type="button" aria-label="Close">×</button><div id="productModalContent"></div></section>';document.body.appendChild(modal);
function productCard(p,compact=false){const saved=wishlist.includes(p.id);return `<article class="product-card ${compact?'compact-card':''}"><div class="product-image-wrap"><img class="product-image" src="${escapeHTML(p.image||"")}" alt="${escapeHTML(p.name)}" loading="lazy"><span class="product-tag">${escapeHTML(p.tag||"NEW")}</span><button class="wishlist-button ${saved?'saved':''}" type="button" data-wishlist="${p.id}" aria-label="${saved?'Remove from':'Add to'} wishlist">${saved?'♥':'♡'}</button><button class="quick-add" type="button" data-add="${p.id}" aria-label="Add ${escapeHTML(p.name)} to cart">+</button></div><div class="product-info"><span class="product-category">${escapeHTML(p.category||"General")}</span><h3>${escapeHTML(p.name||"Unnamed product")}</h3><div class="product-rating" data-open-product="${p.id}"><small>Read reviews & rate this product →</small></div><div class="product-bottom"><strong class="product-price">${money(p.price)}</strong><button class="add-cart-button" type="button" data-add="${p.id}">Add to cart</button></div><button class="quick-view-button" type="button" data-open-product="${p.id}">View details & reviews →</button></div></article>`}
function renderCustomCategoryLinks(){
  const nav=$("storeNav");
  if(!nav)return;
  const builtIn=["All",...builtInCategories];
  storeCategories.forEach(name=>{
    if(builtIn.some(item=>normalizeCategory(item)===normalizeCategory(name)))return;
    if(Array.from(nav.querySelectorAll("a")).some(link=>normalizeCategory(link.dataset.page||link.textContent)===normalizeCategory(name)))return;
    const link=document.createElement("a");
    link.className="custom-category-link";
    link.dataset.page=name;
    link.href="shop.html?category="+encodeURIComponent(name);
    link.textContent=name;
    nav.appendChild(link);
  });
  nav.querySelectorAll("a").forEach(link=>link.classList.toggle("active",normalizeCategory(link.dataset.page||"")===normalizeCategory(category)));
}
function render(){const term=search.value.trim().toLowerCase().replace(/[\s-]+/g,"");const wanted=canonicalStoreCategory(category);let items=products.filter(p=>{const inCategory=wanted==="all"||categoryMatchesProduct(p,wanted);const text=(String(p.name||p.title||"")+" "+normalizeCategory(p.category)+" "+[p.brand,p.tag,p.description].join(" ")).toLowerCase().replace(/[\s-]+/g,"");return inCategory&&(!term||text.includes(term))});if($("wishlistToggle").classList.contains("active"))items=items.filter(p=>wishlist.includes(p.id));if(sort.value==="low-high")items.sort((a,b)=>a.price-b.price);else if(sort.value==="high-low")items.sort((a,b)=>b.price-a.price);else if(sort.value==="name")items.sort((a,b)=>String(a.name).localeCompare(String(b.name)));grid.innerHTML=items.map(p=>productCard(p)).join("");$("emptyProducts").hidden=items.length>0;$("wishlistCount").textContent=wishlist.length;}
function renderDiscovery(){const recent=recentlyViewed.map(id=>products.find(p=>p.id===id)).filter(Boolean).slice(0,4);$("recentGrid").innerHTML=recent.map(p=>productCard(p,true)).join("");$("recentSection").hidden=!recent.length;let preferred=recent[0]?.category;let rec=products.filter(p=>!recentlyViewed.includes(p.id)&&(!preferred||p.category===preferred)).slice(0,4);if(rec.length<2)rec=products.filter(p=>!recentlyViewed.includes(p.id)).slice(0,4);$("recommendGrid").innerHTML=rec.map(p=>productCard(p,true)).join("");$("recommendSection").hidden=!rec.length;}
search.addEventListener("input",render);sort.addEventListener("change",render);$("wishlistToggle").addEventListener("click",()=>{$("wishlistToggle").classList.toggle("active");$("showAllProducts").classList.toggle("active",!$("wishlistToggle").classList.contains("active"));render()});$("showAllProducts").addEventListener("click",()=>{$("wishlistToggle").classList.remove("active");$("showAllProducts").classList.add("active");render()});
function saveCart(){localStorage.setItem("kartzukiCart",JSON.stringify(cart))}
function cartSubtotal(){return cart.reduce((sum,item)=>{const p=products.find(x=>x.id===item.id);return sum+(p?p.price*item.quantity:0)},0)}
function update(){cartItems.innerHTML="";let count=0,total=0;cart.forEach(item=>{let p=products.find(x=>x.id===item.id);if(!p)return;count+=item.quantity;total+=p.price*item.quantity;let row=document.createElement("div");row.className="cart-row";row.innerHTML=`<img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}"><div><h3>${escapeHTML(p.name)}</h3><p>${money(p.price)}</p><div class="cart-quantity"><button data-action="decrease" data-id="${p.id}">−</button><span>${item.quantity}</span><button data-action="increase" data-id="${p.id}">+</button></div></div><button class="cart-remove" data-action="remove" data-id="${p.id}" aria-label="Remove item">×</button>`;cartItems.appendChild(row)});$("cartCount").textContent=count;$("drawerItemCount").textContent="("+count+")";$("cartSubtotal").textContent=money(total);cartEmpty.style.display=count?"none":"block";cartSummary.style.display=count?"block":"none";saveCart();if(appliedCoupon&&appliedCoupon.subtotal!==total){appliedCoupon=null;$("couponFeedback").textContent="Cart changed. Reapply your promo code.";$("couponDiscountRow").hidden=true} }
function openCart(){$("cartDrawer").classList.add("open");$("drawerBackdrop").classList.add("open");$("cartDrawer").setAttribute("aria-hidden","false");document.body.style.overflow="hidden"}function closeCart(){$("cartDrawer").classList.remove("open");$("drawerBackdrop").classList.remove("open");$("cartDrawer").setAttribute("aria-hidden","true");document.body.style.overflow=""}
$("cartOpenButton").addEventListener("click",openCart);$("cartCloseButton").addEventListener("click",closeCart);$("drawerBackdrop").addEventListener("click",closeCart);document.addEventListener("keydown",e=>{if(e.key==="Escape"){if($("checkoutBackdrop").classList.contains("open"))closeCheckout();else closeCart();modal.classList.remove("open")}});
function openProduct(id){
  const p=products.find(x=>x.id===id);
  if(!p)return;
  recentlyViewed=[id,...recentlyViewed.filter(x=>x!==id)].slice(0,8);
  saveLocal();
  renderDiscovery();
  $("productModalContent").innerHTML=`
    <div class="modal-product-layout">
      <img class="modal-product-image" src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}">
      <div class="modal-product-info">
        <span class="products-kicker">${escapeHTML(p.category)}</span>
        <h2>${escapeHTML(p.name)}</h2>
        <strong class="modal-price">${money(p.price)}</strong>
        <p class="modal-description">${escapeHTML(p.description||"A carefully selected KARTZUKI find. Add it to your cart or save it to your wishlist.")}</p>
        <div class="modal-actions">
          <button class="store-primary-button" data-add="${p.id}">Add to cart</button>
          <button class="feature-chip" data-wishlist="${p.id}">${wishlist.includes(p.id)?'♥ Saved':'♡ Save to wishlist'}</button>
        </div>
      </div>
    </div>
    <div class="review-area">
      <div class="review-heading">
        <div><span class="products-kicker">CUSTOMER FEEDBACK</span><h3>Ratings & reviews</h3></div>
        <span id="reviewAverage">Loading...</span>
      </div>
      <div id="reviewList" class="review-list"><p class="muted">Loading reviews...</p></div>
      <form id="reviewForm" class="review-form">
        <h4>Share your experience</h4>
        <label>Your rating<select name="rating" required>
          <option value="5">★★★★★ — Excellent</option>
          <option value="4">★★★★☆ — Good</option>
          <option value="3">★★★☆☆ — Average</option>
          <option value="2">★★☆☆☆ — Not great</option>
          <option value="1">★☆☆☆☆ — Poor</option>
        </select></label>
        <label>Your review<textarea name="comment" minlength="5" maxlength="600" required placeholder="What did you think of this product?"></textarea></label>
        <p id="reviewFeedback" class="review-feedback" role="status" aria-live="polite"></p>
        <button class="store-primary-button" type="submit">Submit review</button>
        <small>Only customers who purchased this product can review it. One review per customer.</small>
      </form>
    </div>`;
  modal.classList.add("open");
  loadReviews(p.id);
  $("reviewForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const form=e.target;
    const feedback=$("reviewFeedback");
    const button=form.querySelector('button[type="submit"]');
    feedback.className="review-feedback";
    if(!user){
      feedback.classList.add("error");
      feedback.textContent="Please sign in before submitting a review.";
      return;
    }
    const values=new FormData(form);
    button.disabled=true;
    button.textContent="Submitting...";
    feedback.textContent="Sending your review...";
    try{
      const response=await fetch(`/api/products/${p.id}/reviews`,{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        credentials:"same-origin",
        body:JSON.stringify({rating:values.get("rating"),comment:values.get("comment")})
      });
      const result=await response.json();
      if(!response.ok)throw new Error(result.message||"Your review could not be submitted.");
      feedback.classList.add("success");
      feedback.textContent=result.message||"Thanks for your review!";
      form.reset();
      await loadReviews(p.id);
    }catch(error){
      feedback.classList.add("error");
      feedback.textContent=error.message||"Something went wrong. Please try again.";
    }finally{
      button.disabled=false;
      button.textContent="Submit review";
    }
  });
}
async function loadReviews(id){try{const r=await fetch(`/api/products/${id}/reviews`),data=await r.json();$("reviewAverage").textContent=data.count?`${data.average.toFixed(1)} / 5 · ${data.count} review(s)`:"No ratings yet";$("reviewList").innerHTML=data.reviews.length?data.reviews.map(r=>`<article class="review-item"><div><b>${escapeHTML(r.customerName)}</b><span>${"★".repeat(r.rating)}${"☆".repeat(5-r.rating)}</span></div><p>${escapeHTML(r.comment)}</p><small>${new Date(r.createdAt).toLocaleDateString()}</small></article>`).join(""):'<p class="muted">Be the first to review this product after purchasing it.</p>'}catch{$("reviewList").innerHTML='<p class="muted">Reviews could not be loaded right now.</p>'}}
$("productModalClose").addEventListener("click",()=>modal.classList.remove("open"));modal.addEventListener("click",e=>{if(e.target===modal)modal.classList.remove("open")});
function toggleWishlist(id){wishlist=wishlist.includes(id)?wishlist.filter(x=>x!==id):[...wishlist,id];saveLocal();render();renderDiscovery();toast(wishlist.includes(id)?"Saved to your wishlist.":"Removed from your wishlist.")}
document.addEventListener("click",e=>{const w=e.target.closest("[data-wishlist]");if(w){e.preventDefault();e.stopPropagation();toggleWishlist(Number(w.dataset.wishlist));if(modal.classList.contains("open")){const p=products.find(x=>x.id===Number(w.dataset.wishlist));if(p)$("productModalContent").querySelector("[data-wishlist]").textContent=wishlist.includes(p.id)?"♥ Saved":"♡ Save to wishlist"}return}const v=e.target.closest("[data-open-product]");if(v){openProduct(Number(v.dataset.openProduct));return}const a=e.target.closest("[data-add]");if(a){const id=Number(a.dataset.add),p=products.find(x=>x.id===id);if(!p)return;const found=cart.find(x=>x.id===id);if(found){if(found.quantity>=p.stock){toast("No more stock is available.");return}found.quantity++}else{if(p.stock<1){toast("This product is out of stock.");return}cart.push({id,quantity:1})}update();toast(p.name+" added to your cart.")}});
cartItems.addEventListener("click",e=>{const b=e.target.closest("[data-action]");if(!b)return;const id=Number(b.dataset.id),item=cart.find(x=>x.id===id),p=products.find(x=>x.id===id);if(!item)return;if(b.dataset.action==="increase"&&item.quantity<p.stock)item.quantity++;else if(b.dataset.action==="decrease"){item.quantity--;if(item.quantity<1)cart.splice(cart.indexOf(item),1)}else if(b.dataset.action==="remove")cart.splice(cart.indexOf(item),1);update()});
// Coupon entry and totals are inserted into the existing checkout form.
const couponBox=document.createElement("div");couponBox.className="coupon-box";couponBox.innerHTML='<label for="couponCode">Promo code</label><div><input id="couponCode" type="text" placeholder="Enter promo code" autocomplete="off"><button type="button" id="applyCoupon">Apply</button></div><small id="couponFeedback">Try KARTZUKI10 for 10% off orders of ₦20,000 or more (up to ₦5,000).</small><div class="checkout-total-lines"><p><span>Subtotal</span><b id="checkoutSubtotal">₦0</b></p><p id="couponDiscountRow" hidden><span>Discount</span><b id="checkoutDiscount">−₦0</b></p><p class="checkout-grand-total"><span>Total</span><b id="checkoutTotal">₦0</b></p></div>';
$("checkoutForm").insertBefore(couponBox,$("placeOrderButton"));
function updateCheckoutTotals(){const subtotal=cartSubtotal(),discount=appliedCoupon?appliedCoupon.discount:0;$("checkoutSubtotal").textContent=money(subtotal);$("checkoutDiscount").textContent="−"+money(discount);$("couponDiscountRow").hidden=!discount;$("checkoutTotal").textContent=money(subtotal-discount)}
$("applyCoupon").addEventListener("click",async()=>{const code=$("couponCode").value.trim();if(!code){$("couponFeedback").textContent="Enter a promo code first.";return}try{const r=await fetch("/api/coupons/validate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code,subtotal:cartSubtotal()})});const data=await r.json();if(!r.ok)throw new Error(data.message);appliedCoupon={code:data.code,discount:data.discount,subtotal:data.subtotal};$("couponFeedback").textContent=data.message;updateCheckoutTotals();toast("Promo code applied!")}catch(err){appliedCoupon=null;$("couponFeedback").textContent=err.message;updateCheckoutTotals()}});
function openCheckout(){updateCheckoutTotals();$("checkoutBackdrop").classList.add("open");$("checkoutBackdrop").setAttribute("aria-hidden","false");document.body.style.overflow="hidden";setTimeout(()=>$("checkoutPhone").focus(),180)}
function closeCheckout(){$("checkoutBackdrop").classList.remove("open");$("checkoutBackdrop").setAttribute("aria-hidden","true");if(!$("cartDrawer").classList.contains("open"))document.body.style.overflow=""}
$("checkoutButton").addEventListener("click",()=>{if(!cart.length){toast("Your cart is empty.");return}if(!user){toast("Please sign in before checkout.");setTimeout(()=>location.href="signin.html",700);return}openCheckout()});$("checkoutClose").addEventListener("click",closeCheckout);$("checkoutBackdrop").addEventListener("click",e=>{if(e.target.id==="checkoutBackdrop")closeCheckout()});
$("checkoutForm").addEventListener("submit",async e=>{e.preventDefault();const fields=Object.fromEntries(new FormData(e.target));const button=$("placeOrderButton");button.disabled=true;button.textContent="Placing order...";try{const response=await fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({...fields,couponCode:appliedCoupon?.code||"",items:cart})});const result=await response.json();if(!response.ok)throw new Error(result.message||"Unable to place order.");cart.splice(0,cart.length);appliedCoupon=null;update();closeCheckout();closeCart();toast("Order "+result.order.id+" placed!");setTimeout(()=>location.href="orders.html",900)}catch(error){toast(error.message)}finally{button.disabled=false;button.textContent="Place order →"}});
$("storeMenuToggle").addEventListener("click",()=>{const open=$("storeNav").classList.toggle("open");$("storeMenuToggle").setAttribute("aria-expanded",String(open))});
Promise.all([
  fetch("/api/categories").then(r=>r.json()).catch(()=>({categories:[]})),
  fetch("/api/products").then(r=>r.json())
]).then(([categoryData,productData])=>{
  const saved=Array.isArray(categoryData.categories)?categoryData.categories:[];
  storeCategories=saved.length?saved:storeCategories;
  products=Array.isArray(productData.products)?productData.products:[];
  renderCustomCategoryLinks();
  render();update();renderDiscovery();
}).catch(()=>{
  products=[];renderCustomCategoryLinks();render();update();renderDiscovery();
});
});
