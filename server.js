// =============================================
// KARTZUKI - LOCAL DEVELOPMENT SERVER
// Uses only built-in Node.js modules.
// =============================================

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA_FOLDER = path.join(ROOT, "data");
const USERS_FILE = path.join(DATA_FOLDER, "users.json");
const PRODUCTS_FILE = path.join(DATA_FOLDER, "products.json");
const CATEGORIES_FILE = path.join(DATA_FOLDER, "categories.json");
const ORDERS_FILE = path.join(DATA_FOLDER, "orders.json");
const REVIEWS_FILE = path.join(DATA_FOLDER, "reviews.json");
const COUPONS_FILE = path.join(DATA_FOLDER, "coupons.json");
const ADMIN_READ_FILE = path.join(DATA_FOLDER, "admin-read.json");

// Sessions are kept in memory while the server is running.
const sessions = new Map();

if (!fs.existsSync(DATA_FOLDER)) {
    fs.mkdirSync(DATA_FOLDER, { recursive: true });
}

if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, "[]", "utf8");
if (!fs.existsSync(CATEGORIES_FILE)) fs.writeFileSync(CATEGORIES_FILE, JSON.stringify(["Men","Women","Kids","Electronics","Home","Style","Lifestyle"], null, 2));
if (!fs.existsSync(ORDERS_FILE)) fs.writeFileSync(ORDERS_FILE, "[]", "utf8");
if (!fs.existsSync(REVIEWS_FILE)) fs.writeFileSync(REVIEWS_FILE, "[]", "utf8");
if (!fs.existsSync(COUPONS_FILE)) fs.writeFileSync(COUPONS_FILE, JSON.stringify([{code:"KARTZUKI10",type:"percent",value:10,minSubtotal:20000,maxDiscount:5000,active:true,usedCount:0}], null, 2), "utf8");
if (!fs.existsSync(ADMIN_READ_FILE)) fs.writeFileSync(ADMIN_READ_FILE, JSON.stringify({ids:[]}, null, 2), "utf8");
if (!fs.existsSync(PRODUCTS_FILE)) {
    const seed = [
      [1,"Wireless Headphones","Electronics",38500,8,"POPULAR","https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700&auto=format&fit=crop&q=80"],
      [2,"Minimal Wristwatch","Style",42000,5,"FEATURED","https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700&auto=format&fit=crop&q=80"],
      [3,"Modern Desk Lamp","Home",27500,7,"HOME PICK","https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=700&auto=format&fit=crop&q=80"],
      [4,"Everyday Backpack","Lifestyle",31500,12,"NEW","https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=700&auto=format&fit=crop&q=80"],
      [5,"Smart Fitness Watch","Electronics",56000,4,"TRENDING","https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700&auto=format&fit=crop&q=80"],
      [6,"Classic Sunglasses","Women",18500,9,"STYLE","https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=700&auto=format&fit=crop&q=80"],
      [7,"Ceramic Coffee Set","Home",22000,9,"POPULAR","https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=700&auto=format&fit=crop&q=80"],
      [8,"Portable Speaker","Electronics",29500,6,"NEW","https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=700&auto=format&fit=crop&q=80"],
      [9,"Men's Casual Sneakers","Men",47500,10,"BEST SELLER","https://images.unsplash.com/photo-1549298916-b41d501d3772?w=700&auto=format&fit=crop&q=80"],
      [10,"Women's Everyday Bag","Women",39500,7,"NEW","https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=700&auto=format&fit=crop&q=80"],
      [11,"Kids' Colourful Trainers","Kids",24000,8,"KIDS PICK","https://images.unsplash.com/photo-1514989940723-e8e51635b782?w=700&auto=format&fit=crop&q=80"],
      [12,"Wireless Earbuds","Electronics",26500,15,"POPULAR","https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?w=700&auto=format&fit=crop&q=80"],
      [13,"Men's Everyday Hoodie","Men",28500,11,"COMFORT","https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=700&auto=format&fit=crop&q=80"],
      [14,"Women's Classic Trainers","Women",44500,5,"TRENDING","https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=700&auto=format&fit=crop&q=80"],
      [15,"Kids' School Backpack","Kids",19500,13,"SCHOOL ESSENTIAL","https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=700&auto=format&fit=crop&q=80"],
      [16,"Soft Living Cushion","Lifestyle",12500,14,"HOME STYLE","https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=700&auto=format&fit=crop&q=80"]
    ].map(x=>({id:x[0],name:x[1],category:x[2],price:x[3],stock:x[4],tag:x[5],image:x[6]}));
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(seed, null, 2), "utf8");
}

function readUsers() {
    try {
        return JSON.parse(fs.readFileSync(USERS_FILE, "utf8"));
    } catch (error) {
        console.error("Could not read users.json:", error);
        return [];
    }
}

function saveUsers(users) { fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), "utf8"); }
function readData(file, fallback=[]) { try { return JSON.parse(fs.readFileSync(file,"utf8")); } catch { return fallback; } }
function writeData(file, data) { fs.writeFileSync(file, JSON.stringify(data,null,2),"utf8"); }
function canonicalStoreCategory(value) {
    const clean = String(value ?? "").toLowerCase()
        .replace(/&/g, " and ").replace(/[’'`]/g, "")
        .replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
    if (!clean) return "";
    // Keep custom categories from the admin list exact before applying aliases.
    const savedCategories = readData(CATEGORIES_FILE, []);
    const savedCategory = savedCategories.find(category => {
        const savedClean = String(category ?? "").toLowerCase()
            .replace(/&/g, " and ").replace(/[’'`]/g, "")
            .replace(/[^a-z0-9]+/g, " ").trim().replace(/\\s+/g, " ");
        return savedClean === clean;
    });
    if (savedCategory) return String(savedCategory).trim();
    const rules = [
        ["Men", /^(men|mens|man|male)(\s|$)|\b(menswear|men clothing|mens clothing|men fashion|mens fashion)\b/],
        ["Women", /^(women|womens|woman|female|ladies|lady)(\s|$)|\b(womenswear|women clothing|womens clothing|women fashion|womens fashion)\b/],
        ["Kids", /^(kids|kid|children|child|boys|girls)(\s|$)|\b(kidswear|childrens clothing|kids clothing)\b/],
        ["Electronics", /^(electronics|electronic|gadgets|tech|technology|devices)(\s|$)/],
        ["Home", /^(home|household|homeware|home decor|furniture|kitchen)(\s|$)/],
        ["Style", /^(style|accessories|fashion accessories|watches|jewellery|jewelry|sunglasses)(\s|$)/],
        ["Lifestyle", /^(lifestyle|travel|bags|sports|fitness)(\s|$)/]
    ];
    for (const [label, pattern] of rules) if (pattern.test(clean)) return label;
    return String(value).trim();
}
function requireUser(req) { const s=getSession(req); return s ? readUsers().find(u=>u.id===s.userId) : null; }
function requireAdmin(req) { const u=requireUser(req); return u && u.role==="admin" ? u : null; }

function sendJson(res, statusCode, data, extraHeaders = {}) {
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        ...extraHeaders
    });
    res.end(JSON.stringify(data));
}

function readRequestBody(req) {
    return new Promise((resolve, reject) => {
        let body = "";

        req.on("data", chunk => {
            body += chunk;
            if (body.length > 5_000_000) {
                reject(new Error("Request body is too large."));
                req.destroy();
            }
        });

        req.on("end", () => {
            try {
                resolve(body ? JSON.parse(body) : {});
            } catch (error) {
                reject(new Error("Invalid request data."));
            }
        });

        req.on("error", reject);
    });
}

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
    return new Promise((resolve, reject) => {
        crypto.scrypt(password, salt, 64, (error, derivedKey) => {
            if (error) return reject(error);
            resolve({ salt, hash: derivedKey.toString("hex") });
        });
    });
}

function verifyPassword(password, user) {
    return new Promise((resolve, reject) => {
        crypto.scrypt(password, user.salt, 64, (error, derivedKey) => {
            if (error) return reject(error);
            const savedHash = Buffer.from(user.passwordHash, "hex");
            resolve(savedHash.length === derivedKey.length && crypto.timingSafeEqual(savedHash, derivedKey));
        });
    });
}

function getCookies(req) {
    const cookieHeader = req.headers.cookie || "";
    return Object.fromEntries(cookieHeader.split(";").map(part => {
        const index = part.indexOf("=");
        if (index === -1) return ["", ""];
        return [part.slice(0, index).trim(), decodeURIComponent(part.slice(index + 1).trim())];
    }).filter(([key]) => key));
}

function getSession(req) {
    const cookies = getCookies(req);
    const sessionId = cookies.kartzuki_session;
    if (!sessionId) return null;

    const session = sessions.get(sessionId);
    if (!session) return null;

    if (session.expiresAt < Date.now()) {
        sessions.delete(sessionId);
        return null;
    }

    return { id: sessionId, ...session };
}

function createSession(res, user, rememberMe) {
    const sessionId = crypto.randomBytes(32).toString("hex");
    const maxAge = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;

    sessions.set(sessionId, {
        userId: user.id,
        name: user.name,
        username: user.username || user.name,
        email: user.email,
        role: user.role || "customer",
        expiresAt: Date.now() + maxAge
    });

    const cookieParts = [
        `kartzuki_session=${encodeURIComponent(sessionId)}`,
        "HttpOnly",
        "SameSite=Lax",
        "Path=/",
        `Max-Age=${Math.floor(maxAge / 1000)}`
    ];

    // In production, serve the site over HTTPS and add the Secure cookie flag.
    res.setHeader("Set-Cookie", cookieParts.join("; "));
}

function clearSession(req, res) {
    const cookies = getCookies(req);
    if (cookies.kartzuki_session) sessions.delete(cookies.kartzuki_session);
    res.setHeader("Set-Cookie", "kartzuki_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0");
}

function safeUser(user) {
    return { id: user.id, name: user.name, username: user.username || user.name, email: user.email, role: user.role || "customer" };
}

const mimeTypes = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".mp3": "audio/mpeg"
};

function serveStatic(req, res, pathname) {
    let requestedPath = pathname === "/" ? "/index.html" : pathname;
    let filePath = path.resolve(ROOT, "." + requestedPath);

    if (!filePath.startsWith(ROOT + path.sep) && filePath !== ROOT) {
        res.writeHead(403);
        return res.end("Forbidden");
    }

    // Store, order history and admin pages require a server session.
    if (["/shop.html","/orders.html","/admin.html"].includes(requestedPath) && !getSession(req)) {
        res.writeHead(302, { Location: "/signin.html" });
        return res.end();
    }
    if (requestedPath === "/admin.html" && !(getSession(req) && getSession(req).role === "admin")) {
        res.writeHead(302, { Location: "/signin.html" }); return res.end();
    }

    fs.readFile(filePath, (error, content) => {
        if (error) {
            res.writeHead(error.code === "ENOENT" ? 404 : 500, { "Content-Type": "text/plain; charset=utf-8" });
            return res.end(error.code === "ENOENT" ? "Page not found" : "Unable to open file");
        }

        res.writeHead(200, {
            "Content-Type": mimeTypes[path.extname(filePath).toLowerCase()] || "application/octet-stream",
            "X-Content-Type-Options": "nosniff"
        });
        res.end(content);
    });
}

// Admin account setup.
// If KARTZUKI_ADMIN_PASSWORD is set in Render, synchronize the existing
// admin account with that password without deleting any customer accounts.
async function ensureAdmin() {
    const email = (process.env.KARTZUKI_ADMIN_EMAIL || "admin@kartzuki.local").trim().toLowerCase();
    const password = process.env.KARTZUKI_ADMIN_PASSWORD || "KartzukiAdmin2026!";
    const users = readUsers();
    const existing = users.find(user => String(user.email || "").toLowerCase() === email);

    if (existing) {
        if (process.env.KARTZUKI_ADMIN_PASSWORD) {
            const passwordData = await hashPassword(password);
            existing.salt = passwordData.salt;
            existing.passwordHash = passwordData.hash;
            existing.role = "admin";
            saveUsers(users);
            console.log("Admin password synchronized from environment settings:", email);
        }
        return;
    }

    const passwordData = await hashPassword(password);
    const latestUsers = readUsers();
    const existingAgain = latestUsers.find(user => String(user.email || "").toLowerCase() === email);

    if (existingAgain) {
        if (process.env.KARTZUKI_ADMIN_PASSWORD) {
            existingAgain.salt = passwordData.salt;
            existingAgain.passwordHash = passwordData.hash;
            existingAgain.role = "admin";
            saveUsers(latestUsers);
        }
        return;
    }

    latestUsers.push({
        id: crypto.randomUUID(),
        name: "KARTZUKI Admin",
        email,
        salt: passwordData.salt,
        passwordHash: passwordData.hash,
        role: "admin",
        createdAt: new Date().toISOString()
    });
    saveUsers(latestUsers);
    console.log("Admin account ready:", email);
}

const adminReady = ensureAdmin().catch(error => {
    console.error("Admin account setup failed:", error);
    throw error;
});

const server = http.createServer(async (req, res) => {
    const requestUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    const pathname = decodeURIComponent(requestUrl.pathname);

    try {
        await adminReady;
        if (req.method === "POST" && pathname === "/api/auth/register") {
            const { name, username, email, password } = await readRequestBody(req);
            const cleanName = String(name || "").trim();
            const cleanUsername = String(username || "").trim();
            const cleanEmail = String(email || "").trim().toLowerCase();
            const cleanPassword = String(password || "");

            if (cleanName.length < 2) return sendJson(res, 400, { message: "Please enter your full name." });
            if (!/^[A-Za-z0-9_]{2,20}$/.test(cleanUsername)) return sendJson(res, 400, { message: "Username must be 2–20 letters, numbers or underscores." });
            if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) return sendJson(res, 400, { message: "Please enter a valid email address." });
            if (cleanPassword.length < 8) return sendJson(res, 400, { message: "Password must contain at least 8 characters." });

            const users = readUsers();
            if (users.some(user => user.email === cleanEmail)) return sendJson(res, 409, { message: "An account with this email already exists. Please sign in." });
            if (users.some(user => (user.username || "").toLowerCase() === cleanUsername.toLowerCase())) return sendJson(res, 409, { message: "That username is already taken. Please choose another." });

            const passwordData = await hashPassword(cleanPassword);
            const user = {
                id: crypto.randomUUID(),
                name: cleanName,
                username: cleanUsername,
                email: cleanEmail,
                salt: passwordData.salt,
                passwordHash: passwordData.hash,
                createdAt: new Date().toISOString()
            };

            users.push(user);
            saveUsers(users);
            return sendJson(res, 201, { message: "Account created successfully. You can now sign in." });
        }

        if (req.method === "POST" && pathname === "/api/auth/login") {
            const { email, password, rememberMe } = await readRequestBody(req);
            const identifier = String(email || "").trim().toLowerCase();
            const cleanPassword = String(password || "");
            const user = readUsers().find(item => item.email === identifier || (item.username || "").toLowerCase() === identifier);

            if (!user || !(await verifyPassword(cleanPassword, user))) {
                return sendJson(res, 401, { message: "Incorrect email or password." });
            }

            createSession(res, user, Boolean(rememberMe));
            return sendJson(res, 200, {
                message: "Signed in successfully.",
                user: safeUser(user)
            });
        }

        if (req.method === "GET" && pathname === "/api/auth/me") {
            const session = getSession(req);
            if (!session) return sendJson(res, 401, { message: "You are not signed in." });
            return sendJson(res, 200, { user: { id: session.userId, name: session.name, username: session.username, email: session.email, role: session.role } });
        }

        if (req.method === "POST" && pathname === "/api/auth/logout") {
            clearSession(req, res);
            return sendJson(res, 200, { message: "Signed out." });
        }

        if (req.method === "POST" && pathname === "/api/auth/forgot-password") {
            // Password reset emails are not configured in this local starter server.
            return sendJson(res, 501, { message: "Password recovery is not configured yet." });
        }

        // Public product, category, review and coupon data
        if (req.method === "GET" && pathname === "/api/products") {
            const products = readData(PRODUCTS_FILE).map(product => ({
                ...product,
                category: canonicalStoreCategory(product.category)
            }));
            return sendJson(res, 200, { products });
        }
        if (req.method === "GET" && pathname === "/api/categories") return sendJson(res,200,{categories:readData(CATEGORIES_FILE)});
        if (req.method === "GET" && /^\/api\/products\/\d+\/reviews$/.test(pathname)) {
            const productId=Number(pathname.split("/")[3]);
            const reviews=readData(REVIEWS_FILE).filter(r=>r.productId===productId);
            const average=reviews.length?reviews.reduce((n,r)=>n+r.rating,0)/reviews.length:0;
            return sendJson(res,200,{reviews,average,count:reviews.length});
        }
        if (req.method === "POST" && /^\/api\/products\/\d+\/reviews$/.test(pathname)) {
            const user=requireUser(req);if(!user)return sendJson(res,401,{message:"Please sign in before leaving a review."});
            const productId=Number(pathname.split("/")[3]),body=await readRequestBody(req),rating=Math.floor(Number(body.rating)),comment=String(body.comment||"").trim();
            const product=readData(PRODUCTS_FILE).find(p=>p.id===productId);if(!product)return sendJson(res,404,{message:"Product not found."});
            const hasPurchased=readData(ORDERS_FILE).some(o=>o.userId===user.id&&o.status!=="Cancelled"&&(o.items||[]).some(i=>Number(i.productId)===productId));
            if(!hasPurchased)return sendJson(res,403,{message:"You can review a product after purchasing it."});
            if(rating<1||rating>5||comment.length<5||comment.length>600)return sendJson(res,400,{message:"Choose 1–5 stars and write a review of 5–600 characters."});
            const reviews=readData(REVIEWS_FILE);if(reviews.some(r=>r.productId===productId&&r.userId===user.id))return sendJson(res,409,{message:"You have already reviewed this product."});
            const review={id:crypto.randomUUID(),productId,userId:user.id,customerName:user.username||user.name,rating,comment,createdAt:new Date().toISOString()};reviews.unshift(review);writeData(REVIEWS_FILE,reviews);
            return sendJson(res,201,{message:"Thanks for your review!",review});
        }
        if (req.method === "POST" && pathname === "/api/coupons/validate") {
            const body=await readRequestBody(req),code=String(body.code||"").trim().toUpperCase(),subtotal=Math.max(0,Number(body.subtotal)||0);
            const coupon=readData(COUPONS_FILE).find(c=>String(c.code).toUpperCase()===code&&c.active!==false);
            if(!coupon)return sendJson(res,404,{message:"That promo code is not valid."});
            if(coupon.expiresAt&&new Date(coupon.expiresAt).getTime()<Date.now())return sendJson(res,400,{message:"That promo code has expired."});
            if(Number.isFinite(Number(coupon.usageLimit))&&Number(coupon.usageLimit)>0&&Number(coupon.usedCount||0)>=Number(coupon.usageLimit))return sendJson(res,400,{message:"That promo code has reached its usage limit."});
            if(subtotal<Number(coupon.minSubtotal||0))return sendJson(res,400,{message:"Your cart does not meet the minimum spend for this code."});
            const discount=coupon.type==="fixed"?Math.min(subtotal,Number(coupon.value)||0):Math.min(subtotal,Math.min(subtotal*(Number(coupon.value)||0)/100,Number(coupon.maxDiscount)||subtotal));
            return sendJson(res,200,{code:coupon.code,discount,subtotal,total:subtotal-discount,message:"Promo code applied."});
        }

        if (req.method === "POST" && pathname === "/api/orders") {
            const user=requireUser(req); if(!user) return sendJson(res,401,{message:"Please sign in before placing an order."});
            const body=await readRequestBody(req), items=Array.isArray(body.items)?body.items:[];
            if(!items.length) return sendJson(res,400,{message:"Your cart is empty."});
            const products=readData(PRODUCTS_FILE), orderItems=[];
            for(const item of items){const product=products.find(p=>p.id===Number(item.id));const qty=Math.max(1,Math.floor(Number(item.quantity)||1));if(!product||product.stock<qty)return sendJson(res,400,{message:"One or more products are unavailable or have insufficient stock."});orderItems.push({productId:product.id,name:product.name,price:product.price,quantity:qty,image:product.image});}
            const subtotal=orderItems.reduce((sum,item)=>sum+item.price*item.quantity,0);
            const phone=String(body.phone||""),address=String(body.address||"");
            if(phone.length<7||address.length<8)return sendJson(res,400,{message:"Enter a valid phone number and delivery address."});
            let couponCode="",discount=0,couponToUpdate=null;
            if(body.couponCode){const code=String(body.couponCode).trim().toUpperCase(),coupon=readData(COUPONS_FILE).find(c=>String(c.code).toUpperCase()===code&&c.active!==false);if(!coupon)return sendJson(res,400,{message:"That promo code is no longer valid."});if(coupon.expiresAt&&new Date(coupon.expiresAt).getTime()<Date.now())return sendJson(res,400,{message:"That promo code has expired."});if(Number.isFinite(Number(coupon.usageLimit))&&Number(coupon.usageLimit)>0&&Number(coupon.usedCount||0)>=Number(coupon.usageLimit))return sendJson(res,400,{message:"That promo code has reached its usage limit."});if(subtotal<Number(coupon.minSubtotal||0))return sendJson(res,400,{message:"Your cart no longer meets the minimum spend for this code."});discount=coupon.type==="fixed"?Math.min(subtotal,Number(coupon.value)||0):Math.min(subtotal,Math.min(subtotal*(Number(coupon.value)||0)/100,Number(coupon.maxDiscount)||subtotal));couponCode=coupon.code;coupon.usedCount=Number(coupon.usedCount||0)+1;couponToUpdate=coupon;}
            const total=subtotal-discount;
            const order={id:"KZ-"+Date.now().toString().slice(-8),userId:user.id,customerName:user.username||user.name,email:user.email,phone,address,items:orderItems,subtotal,discount,couponCode,total,status:"Pending",createdAt:new Date().toISOString(),statusHistory:[{status:"Pending",at:new Date().toISOString()}]};
            const orders=readData(ORDERS_FILE);orders.unshift(order);writeData(ORDERS_FILE,orders);
            if(couponToUpdate){const coupons=readData(COUPONS_FILE);writeData(COUPONS_FILE,coupons.map(c=>String(c.code).toUpperCase()===String(couponToUpdate.code).toUpperCase()?couponToUpdate:c));}
            orderItems.forEach(item=>{const product=products.find(p=>p.id===item.productId);product.stock-=item.quantity;});writeData(PRODUCTS_FILE,products);
            return sendJson(res,201,{message:"Order placed successfully.",order});
        }
        if (req.method === "GET" && pathname === "/api/orders/mine") {
            const user=requireUser(req);if(!user)return sendJson(res,401,{message:"Please sign in to view your orders."});
            return sendJson(res,200,{orders:readData(ORDERS_FILE).filter(o=>o.userId===user.id)});
        }
        if (pathname.startsWith("/api/admin/")) {
            const admin=requireAdmin(req);if(!admin)return sendJson(res,403,{message:"Admin access required."});
            if(req.method==="GET"&&pathname==="/api/admin/overview"){
              const orders=readData(ORDERS_FILE),users=readUsers().filter(u=>u.role!=="admin"),products=readData(PRODUCTS_FILE),reviews=readData(REVIEWS_FILE),coupons=readData(COUPONS_FILE);
              const completed=orders.filter(o=>["Paid","Processing","Shipped","Delivered"].includes(o.status));
              const revenue=completed.reduce((n,o)=>n+(Number(o.total)||0),0),today=new Date().toISOString().slice(0,10);
              const todayOrders=orders.filter(o=>String(o.createdAt||"").slice(0,10)===today);
              const days=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);const key=d.toISOString().slice(0,10);return {day:d.toLocaleDateString("en-US",{weekday:"short"}),sales:completed.filter(o=>String(o.createdAt||"").slice(0,10)===key).reduce((n,o)=>n+(Number(o.total)||0),0)};});
              const productSales={};
              completed.forEach(o=>(o.items||[]).forEach(item=>{const key=String(item.productId||item.name);if(!productSales[key])productSales[key]={productId:item.productId,name:item.name||"Product",quantity:0,revenue:0};productSales[key].quantity+=Number(item.quantity)||0;productSales[key].revenue+=(Number(item.price)||0)*(Number(item.quantity)||0);}));
              const lowStock=products.filter(p=>Number(p.stock)<=5).length;
              const customerRows=users.map(u=>({id:u.id,name:u.username||u.name||"Customer",email:u.email||"",phone:u.phone||"",joined:u.createdAt||u.joined||""}));
              return sendJson(res,200,{stats:{revenue,orders:orders.length,todayOrders:todayOrders.length,customers:users.length,products:products.length,pending:orders.filter(o=>o.status==="Pending").length,lowStock,completed:completed.length,averageOrder:completed.length?revenue/completed.length:0},sales:days,topProducts:Object.values(productSales).sort((a,b)=>b.quantity-a.quantity).slice(0,5),orders,customers:customerRows,products,categories:readData(CATEGORIES_FILE),reviews,coupons});
            }
            if(req.method==="GET"&&pathname==="/api/admin/notifications/read"){
              return sendJson(res,200,readData(ADMIN_READ_FILE,{ids:[]}));
            }
            if(req.method==="PATCH"&&pathname==="/api/admin/notifications/read"){
              const body=await readRequestBody(req),current=readData(ADMIN_READ_FILE,{ids:[]});
              const ids=Array.isArray(body.ids)?body.ids.map(String):[];
              current.ids=[...new Set([...(current.ids||[]),...ids])];writeData(ADMIN_READ_FILE,current);
              return sendJson(res,200,{message:"Notifications marked as read."});
            }
            if(req.method==="PATCH"&&pathname.startsWith("/api/admin/inventory/")){
              const id=Number(pathname.split("/").pop()),body=await readRequestBody(req),products=readData(PRODUCTS_FILE),product=products.find(p=>p.id===id);
              const stock=Number(body.stock);if(!product)return sendJson(res,404,{message:"Product not found."});
              if(!Number.isInteger(stock)||stock<0||stock>1000000)return sendJson(res,400,{message:"Enter a valid stock quantity."});
              product.stock=stock;writeData(PRODUCTS_FILE,products);return sendJson(res,200,{message:"Stock updated.",product});
            }
            if(req.method==="PATCH"&&pathname.startsWith("/api/admin/orders/")){const id=pathname.split("/").pop(),body=await readRequestBody(req),orders=readData(ORDERS_FILE),order=orders.find(o=>o.id===id);if(!order)return sendJson(res,404,{message:"Order not found."});const allowed=["Pending","Paid","Processing","Shipped","Delivered","Cancelled"];if(!allowed.includes(body.status))return sendJson(res,400,{message:"Invalid order status."});if(order.status!=="Cancelled"&&body.status==="Cancelled"){const products=readData(PRODUCTS_FILE);order.items.forEach(item=>{const product=products.find(p=>p.id===item.productId);if(product)product.stock+=item.quantity;});writeData(PRODUCTS_FILE,products);}else if(order.status==="Cancelled"&&body.status!=="Cancelled"){const products=readData(PRODUCTS_FILE);for(const item of order.items){const product=products.find(p=>p.id===item.productId);if(!product||product.stock<item.quantity)return sendJson(res,400,{message:"Cannot reactivate this order because an item is out of stock."});}order.items.forEach(item=>{const product=products.find(p=>p.id===item.productId);product.stock-=item.quantity;});writeData(PRODUCTS_FILE,products);}order.status=body.status;order.updatedAt=new Date().toISOString();order.statusHistory=Array.isArray(order.statusHistory)?order.statusHistory:[];order.statusHistory.push({status:body.status,at:order.updatedAt});writeData(ORDERS_FILE,orders);return sendJson(res,200,{message:"Order status updated.",order});}
            if(req.method==="POST"&&pathname==="/api/admin/products"){const body=await readRequestBody(req),products=readData(PRODUCTS_FILE);const image=String(body.image||"");const validImage=/^https?:\/\//i.test(image)||/^data:image\/(jpeg|png|webp);base64,/i.test(image);const product={id:Date.now(),name:String(body.name||"").trim(),category:canonicalStoreCategory(body.category),price:Number(body.price),stock:Number(body.stock),tag:String(body.tag||"NEW"),image};if(!product.name||!product.category||!(product.price>0)||product.stock<0||!validImage)return sendJson(res,400,{message:"Complete the product details and choose a valid image."});if(image.length>1500000)return sendJson(res,413,{message:"That image is too large. Please choose a smaller image."});products.unshift(product);writeData(PRODUCTS_FILE,products);return sendJson(res,201,{product});}
            if(req.method==="PATCH"&&pathname.startsWith("/api/admin/products/")){const id=Number(pathname.split("/").pop()),body=await readRequestBody(req),products=readData(PRODUCTS_FILE),product=products.find(p=>p.id===id);if(!product)return sendJson(res,404,{message:"Product not found."});Object.assign(product,{name:String(body.name??product.name),category:canonicalStoreCategory(body.category??product.category),price:Number(body.price??product.price),stock:Number(body.stock??product.stock),tag:String(body.tag??product.tag),image:String(body.image??product.image)});writeData(PRODUCTS_FILE,products);return sendJson(res,200,{product});}
            if(req.method==="DELETE"&&pathname.startsWith("/api/admin/products/")){const id=Number(pathname.split("/").pop());writeData(PRODUCTS_FILE,readData(PRODUCTS_FILE).filter(p=>p.id!==id));return sendJson(res,200,{message:"Product deleted."});}
            if(req.method==="POST"&&pathname==="/api/admin/categories"){const body=await readRequestBody(req),name=String(body.name||"").trim(),cats=readData(CATEGORIES_FILE);if(!name)return sendJson(res,400,{message:"Enter a category name."});if(cats.some(c=>c.toLowerCase()===name.toLowerCase()))return sendJson(res,409,{message:"That category already exists."});cats.push(name);writeData(CATEGORIES_FILE,cats);return sendJson(res,201,{categories:cats});}
            if(req.method==="DELETE"&&pathname.startsWith("/api/admin/categories/")){const name=decodeURIComponent(pathname.split("/").pop()),cats=readData(CATEGORIES_FILE).filter(c=>c!==name);writeData(CATEGORIES_FILE,cats);return sendJson(res,200,{categories:cats});}
            return sendJson(res,404,{message:"Admin endpoint not found."});
        }
        if (pathname.startsWith("/api/")) return sendJson(res,404,{message:"API endpoint not found."});

        if (req.method !== "GET" && req.method !== "HEAD") {
            res.writeHead(405, { Allow: "GET, HEAD" });
            return res.end("Method not allowed");
        }

        serveStatic(req, res, pathname);
    } catch (error) {
        console.error("Server error:", error);
        if (!res.headersSent) sendJson(res, 500, { message: "Something went wrong on the server. Please try again." });
        else res.end();
    }
});

server.listen(PORT, () => {
    console.log(`KARTZUKI is running at http://localhost:${PORT}`);
    console.log("Keep this terminal open while testing the website.");
});