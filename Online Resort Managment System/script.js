/* ---------- DATA (stored in the browser; replace with PHP + MySQL later) ---------- */
const KEY = 'resortDB_v1';
const seed = {
  users: [],
  rooms: [
    {id:1,name:'101',type:'Standard',price:4500,capacity:2,desc:'Cosy room with garden view.',facilities:'Wi-Fi, TV, Shower',image:'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=900&q=85',active:true},
    {id:2,name:'201',type:'Deluxe',price:7500,capacity:3,desc:'Spacious room with a balcony.',facilities:'Wi-Fi, TV, Balcony, Mini fridge',image:'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=85',active:true},
    {id:3,name:'301',type:'Family Suite',price:12000,capacity:5,desc:'Two bedrooms and a lounge.',facilities:'Wi-Fi, TV, Lounge, Kitchenette',image:'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=900&q=85',active:true}
  ],
  reservations: [],
  faqs: [
    {id:1,q:'What are the check-in and check-out times?',keys:'check in,check out,checkin,checkout,time',a:'Check-in is from 2:00 PM and check-out is by 10:00 AM.'},
    {id:2,q:'What room types are available?',keys:'room type,types,rooms,suite,deluxe,standard',a:'We offer Standard, Deluxe and Family Suite rooms. See the Rooms page for details.'},
    {id:3,q:'How can I make a reservation?',keys:'reservation,reserve,book,booking',a:'Register or log in, open Rooms, pick your dates and click Book.'},
    {id:4,q:'Does the resort provide free Wi-Fi?',keys:'wifi,wi-fi,internet',a:'Yes, free Wi-Fi is available.'},
    {id:5,q:'Does the resort have a swimming pool or restaurant?',keys:'pool,swimming,restaurant,food',a:'Yes, we have a swimming pool and a restaurant.'},
    {id:6,q:'How much are the rooms?',keys:'price,cost,rate,how much',a:'Prices start from Ksh 4,500 per night.'},
    {id:7,q:'How do I cancel a booking?',keys:'cancel,cancellation',a:'Open My Bookings and click Cancel before your check-in date.'}
  ]
};

let db;
try { db = JSON.parse(localStorage.getItem(KEY)) || structuredClone(seed); }
catch { db = structuredClone(seed); }
if (!db.rooms?.length) db = structuredClone(seed);
db.rooms.forEach(r => {
  if (!r.image) {
    const premiumImage = seed.rooms.find(seedRoom => seedRoom.id === r.id);
    if (premiumImage) r.image = premiumImage.image;
  }
});
let session = null, page = 'home', search = {in:'', out:''};
try { session = JSON.parse(sessionStorage.getItem('resortSession')); } catch {}

/* ---------- HELPERS ---------- */
const $ = s => document.querySelector(s);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} };
const setSession = s => { session = s; try { sessionStorage.setItem('resortSession', JSON.stringify(s)); } catch {} };
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nextId = list => list.reduce((m,x) => Math.max(m,x.id), 0) + 1;
const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0,10); };
const nights = (a,b) => (new Date(b) - new Date(a)) / 86400000;
const money = n => 'Ksh ' + Number(n).toLocaleString();
const me = () => session && db.users.find(u => u.id === session.id);
const room = id => db.rooms.find(r => r.id === id);
const customer = id => db.users.find(u => u.id === id)?.name || 'Deleted customer';

function notify(text, type='success') {
  $('#alert').innerHTML = `<div class="alert alert-${type}">${esc(text)}</div>`;
  window.scrollTo(0,0);
}
async function hash(text) {
  if (!window.crypto?.subtle) return btoa(unescape(encodeURIComponent(text))); // demo fallback only
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2,'0')).join('');
}
// Double-booking check: two stays overlap if each starts before the other ends
const isFree = (roomId, a, b, ignore) => !db.reservations.some(r =>
  r.roomId === roomId && r.id !== ignore && r.status !== 'Cancelled' && a < r.out && b > r.in);
const badge = s => `<span class="badge text-bg-${s==='Confirmed'?'success':s==='Pending'?'warning':'secondary'}">${s}</span>`;
const table = (heads, rows) => `<div class="table-responsive box"><table class="table align-middle mb-0">
  <thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead>
  <tbody>${rows.join('') || `<tr><td colspan="${heads.length}" class="text-muted">No records yet.</td></tr>`}</tbody></table></div>`;
const field = (label, name, type='text', value='', extra='required') =>
  `<label class="form-label w-100 mb-2">${label}<input class="form-control" name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
const btn = (text, action, id, color='primary') =>
  `<button type="button" class="btn btn-sm btn-${color} me-1 mb-1" data-act="${action}" data-id="${id ?? ''}">${text}</button>`;

/* ---------- NAVIGATION ---------- */
function renderNav() {
  const links = session?.role === 'admin'
    ? [['dashboard','Dashboard'],['aRooms','Rooms'],['aRes','Reservations'],['customers','Customers'],['faqs','FAQs'],['reports','Reports'],['logout','Logout']]
    : session
    ? [['home','Home'],['rooms','Rooms'],['bookings','My Bookings'],['profile','Profile'],['logout','Logout']]
    : [['home','Home'],['rooms','Rooms'],['login','Login'],['register','Register'],['admin','Admin']];
  $('#nav').innerHTML = '<b>🌴 Sunset Haven Resort</b>' + links.map(([p,t]) => `<button data-page="${p}">${t}</button>`).join('');
}
function go(p) {
  if (p === 'logout') { setSession(null); p = 'home'; }
  page = p; $('#alert').innerHTML = ''; render();
}
function render() {
  if (session && session.role !== 'admin' && !me()) setSession(null);
  const adminPages = ['dashboard','aRooms','aRes','customers','faqs','reports'];
  if (adminPages.includes(page) && session?.role !== 'admin') page = 'admin';
  if (['bookings','profile'].includes(page) && session?.role !== 'customer') page = 'login';
  renderNav();
  $('#app').innerHTML = pages[page]();
}

/* ---------- PAGES ---------- */
const formBox = (title, form, body, button) => `<div class="box mx-auto" style="max-width:440px"><h3>${title}</h3>
  <form data-form="${form}">${body}<button class="btn btn-success w-100 mt-2">${button}</button></form></div>`;

function roomCards() {
  const searched = search.in && search.out;
  const list = db.rooms.filter(r => r.active && (!searched || isFree(r.id, search.in, search.out)));
  return list.map(r => `<div class="col-md-4"><div class="box h-100">
    <div class="room-img" ${r.image ? `style="background-image:url('${esc(encodeURI(r.image))}')"` : ''}></div>
    <h5 class="mt-2">${esc(r.type)} - Room ${esc(r.name)}</h5>
    <p class="mb-1">${esc(r.desc)}</p>
    <small class="text-muted">${esc(r.facilities)} | Up to ${r.capacity} guests</small>
    <p class="fw-bold mt-2">${money(r.price)} / night</p>
    <p><span class="badge text-bg-${searched?'success':'info'}">${searched?'Available for your dates':'Choose dates to check availability'}</span></p>
    ${searched ? `<form data-form="book" data-id="${r.id}">
      ${field('Guests','guests','number',1,`min="1" max="${r.capacity}" required`)}
      <button class="btn btn-success w-100">Book ${nights(search.in,search.out)} night(s): ${money(r.price*nights(search.in,search.out))}</button></form>` : ''}
  </div></div>`).join('') || '<p>No rooms available for those dates.</p>';
}

const pages = {
  home: () => `<div class="hero mb-4"><h1>Book .Relax . Enjoy.</h1><p>Reserve your room online, any time of day.</p>
    <button class="btn btn-light" data-page="rooms">View Rooms</button></div>
    <div class="box"><h5>Contact us</h5>Phone: 0700 222 444 <br>Email:
        sunsethaven@gmail.com</div>`,
        rooms: () => `<form data-form="search" class="box row g-2 align-items-end">
      <div class="col-md-4">${field('Check-in','in','date',search.in,`min="${today()}" required`)}</div>
      <div class="col-md-4">${field('Check-out','out','date',search.out,`min="${today()}" required`)}</div>
      <div class="col-md-4 mb-2"><button class="btn btn-success w-100">Check availability</button></div>
    </form><div class="row g-3">${roomCards()}</div>`,

  register: () => formBox('Create account','register',
    field('Full name','name') + field('Email','email','email') + field('Telephone','phone','tel') +
    field('Password (min 6 characters)','password','password','','minlength="6" required'), 'Register'),

  login: () => formBox('Customer login','login',
    field('Email','email','email') + field('Password','password','password'), 'Log in'),

  admin: () => formBox('Administrator login','admin',
    field('Username','username') + field('Password','password','password'),'log in'),
      profile: () => { const u = me(); return formBox('My profile','profile',
    field('Full name','name','text',u.name) + field('Email','email','email',u.email) + field('Telephone','phone','tel',u.phone), 'Save changes'); },

  bookings: () => '<h3>My Bookings</h3>' + table(['#','Room','Check-in','Check-out','Guests','Total','Status',''],
    db.reservations.filter(r => r.userId === session.id).map(r => `<tr><td>${r.id}</td><td>${esc(r.roomName)}</td>
      <td>${r.in}</td><td>${r.out}</td><td>${r.guests}</td><td>${money(r.total)}</td><td>${badge(r.status)}</td>
      <td>${r.status !== 'Cancelled' && r.in > today() ? btn('Cancel','cancel',r.id,'danger') : ''}</td></tr>`)),

  dashboard: () => {
    const now = today();
    const booked = db.rooms.filter(r => r.active && db.reservations.some(x => x.roomId === r.id && x.status === 'Confirmed' && x.in <= now && x.out > now)).length;
    const stats = [['Customers',db.users.length],['Available today',db.rooms.filter(r=>r.active).length - booked],['Occupied today',booked],['Reservations',db.reservations.length]];
    return '<h3>Dashboard</h3><div class="row g-3">' + stats.map(([t,n]) => `<div class="col-6 col-md-3"><div class="box"><div class="stat">${n}</div>${t}</div></div>`).join('') + '</div>';
  },

  aRooms: () => '<h3>Room Management</h3>' + btn('+ Add room','editRoom') + '<div id="editor"></div>' +
    table(['Room','Type','Price','Guests','Status',''], db.rooms.map(r => `<tr><td>${esc(r.name)}</td><td>${esc(r.type)}</td>
      <td>${money(r.price)}</td><td>${r.capacity}</td><td>${r.active?'Open':'Unavailable'}</td>
      <td>${btn('Edit','editRoom',r.id)}${btn('Remove','delRoom',r.id,'danger')}</td></tr>`)),

  aRes: () => '<h3>Reservation Management</h3><div id="editor"></div>' +
    table(['#','Customer','Room','Check-in','Check-out','Guests','Status','Actions'], db.reservations.map(r => `<tr><td>${r.id}</td>
      <td>${esc(customer(r.userId))}</td><td>${esc(r.roomName)}</td><td>${r.in}</td><td>${r.out}</td><td>${r.guests}</td><td>${badge(r.status)}</td>
      <td>${r.status === 'Pending' ? btn('Confirm','confirm',r.id,'success') : ''}${r.status !== 'Cancelled' ? btn('Edit','editRes',r.id) + btn('Cancel','cancel',r.id,'danger') : ''}</td></tr>`)),

  customers: () => '<h3>Customers</h3>' + table(['Name','Email','Telephone','Joined',''], db.users.map(u => `<tr><td>${esc(u.name)}</td>
    <td>${esc(u.email)}</td><td>${esc(u.phone)}</td><td>${u.created}</td><td>${btn('Delete','delUser',u.id,'danger')}</td></tr>`)),

  faqs: () => '<h3>Chatbot FAQs</h3>' + btn('+ Add FAQ','editFaq') + '<div id="editor"></div>' +
    table(['Question','Keywords','Answer',''], db.faqs.map(f => `<tr><td>${esc(f.q)}</td><td>${esc(f.keys)}</td><td>${esc(f.a)}</td>
      <td>${btn('Edit','editFaq',f.id)}${btn('Delete','delFaq',f.id,'danger')}</td></tr>`)),

  reports: () => {
    const count = s => db.reservations.filter(r => r.status === s).length;
    const month = today().slice(0,7);
    const [y,m] = month.split('-').map(Number);
    const start = Date.UTC(y,m-1,1), end = Date.UTC(y,m,1), days = (end-start)/86400000;
    return `<h3>Reports</h3><button class="btn btn-outline-dark mb-3 no-print" onclick="print()">Print report</button>
      <div class="box"><h5>Reservation summary</h5>Pending: ${count('Pending')} | Confirmed: ${count('Confirmed')} | Cancelled: ${count('Cancelled')}</div>
      <h5>Room occupancy (${month})</h5>` + table(['Room','Type','Nights booked','Occupancy'], db.rooms.map(r => {
        const n = db.reservations.filter(x => x.roomId === r.id && x.status === 'Confirmed').reduce((sum,x) =>
          sum + Math.max(0, (Math.min(Date.parse(x.out),end) - Math.max(Date.parse(x.in),start))/86400000), 0);
        return `<tr><td>${esc(r.name)}</td><td>${esc(r.type)}</td><td>${n}</td><td>${Math.round(n/days*100)}%</td></tr>`;
      }));
  }
};

/* ---------- FORMS ---------- */
const forms = {
  search(d) {
    if (d.in < today() || d.out <= d.in) return notify('Check-out must be after check-in, and dates cannot be in the past.','danger');
    search = d; go('rooms');
  },
  async register(d) {
    const email = d.email.trim().toLowerCase();
    if (db.users.some(u => u.email === email)) return notify('That email is already registered.','danger');
    db.users.push({id:Date.now(), name:d.name.trim(), email, phone:d.phone.trim(), password:await hash(d.password), created:today()});
    save(); go('login'); notify('Account created. Please log in.');
  },
  async login(d) {
    const h = await hash(d.password);
    const u = db.users.find(u => u.email === d.email.trim().toLowerCase() && u.password === h);
    if (!u) return notify('Wrong email or password.','danger');
    setSession({role:'customer', id:u.id}); go('rooms'); notify('Welcome, ' + u.name + '!');
  },
  admin(d) {
    if (d.username !== 'admin' || d.password !== 'admin123') return notify('Wrong admin details.','danger');
    setSession({role:'admin'}); go('dashboard');
  },
  profile(d) {
    const email = d.email.trim().toLowerCase();
    if (db.users.some(u => u.email === email && u.id !== session.id)) return notify('That email is already in use.','danger');
    Object.assign(me(), {name:d.name.trim(), email, phone:d.phone.trim()}); save(); notify('Profile updated.');
  },
  book(d, id) {
    if (session?.role !== 'customer') { go('login'); return notify('Please log in to book.','warning'); }
    const r = room(id);
    if (!isFree(id, search.in, search.out)) return notify('Sorry, that room has just been booked.','danger');
    db.reservations.push({id:nextId(db.reservations), userId:session.id, roomId:id, roomName:r.name, in:search.in, out:search.out,
      guests:Number(d.guests), total:r.price*nights(search.in,search.out), status:'Pending', booked:today()});
    save(); go('bookings'); notify('Reservation submitted. It is pending confirmation by the resort.');
  },
  room(d, id) {
    if (db.rooms.some(r => r.name === d.name && r.id !== id)) return notify('That room number already exists.','danger');
    const data = {...d, price:Number(d.price), capacity:Number(d.capacity), active:d.active === 'yes'};
    id ? Object.assign(room(id), data) : db.rooms.push({id:nextId(db.rooms), ...data});
    save(); render(); notify('Room saved.');
  },
  res(d, id) {
    const r = db.reservations.find(x => x.id === id), rm = room(r.roomId);
    if (d.out <= d.in) return notify('Check-out must be after check-in.','danger');
    if (!isFree(r.roomId, d.in, d.out, id)) return notify('Those dates overlap another booking.','danger');
    if (rm && Number(d.guests) > rm.capacity) return notify('Too many guests for this room.','danger');
    const rate = r.total / nights(r.in, r.out);
    Object.assign(r, {in:d.in, out:d.out, guests:Number(d.guests), total:rate*nights(d.in,d.out)});
    save(); render(); notify('Reservation updated.');
  },
  faq(d, id) {
    id ? Object.assign(db.faqs.find(f => f.id === id), d) : db.faqs.push({id:nextId(db.faqs), ...d});
    save(); render(); notify('FAQ saved.');
  }
};

/* ---------- BUTTON ACTIONS ---------- */
function editor(title, form, id, body) {
  $('#editor').innerHTML = `<div class="box"><h5>${title}</h5><form data-form="${form}" data-id="${id || ''}">${body}
    <button class="btn btn-success mt-2">Save</button></form></div>`;
  $('#editor').scrollIntoView();
}
const actions = {
  editRoom(id) {
    const r = room(id) || {name:'',type:'',price:'',capacity:2,desc:'',facilities:'',image:'',active:true};
    editor(id ? 'Edit room' : 'Add room', 'room', id,
      field('Room number/name','name','text',r.name) + field('Type','type','text',r.type) +
      field('Price per night (Ksh)','price','number',r.price,'min="1" required') +
      field('Max guests','capacity','number',r.capacity,'min="1" required') +
      field('Description','desc','text',r.desc) + field('Facilities','facilities','text',r.facilities) +
      field('Image file or link (optional)','image','text',r.image,'') +
      `<label class="form-label w-100">Status<select class="form-select" name="active"><option value="yes">Open</option><option value="no" ${r.active?'':'selected'}>Unavailable</option></select></label>`);
  },
  delRoom(id) {
    if (db.reservations.some(r => r.roomId === id && r.status !== 'Cancelled' && r.out > today()))
      return notify('This room has current or upcoming bookings. Cancel them first.','danger');
    if (confirm('Remove this room?')) { db.rooms = db.rooms.filter(r => r.id !== id); save(); render(); }
  },
  editRes(id) {
    const r = db.reservations.find(x => x.id === id);
    editor('Edit reservation #' + id, 'res', id, field('Check-in','in','date',r.in) +
      field('Check-out','out','date',r.out) + field('Guests','guests','number',r.guests,'min="1" required'));
  },
  confirm(id) { db.reservations.find(r => r.id === id).status = 'Confirmed'; save(); render(); notify('Reservation confirmed.'); },
  cancel(id) {
    if (!confirm('Cancel this reservation?')) return;
    db.reservations.find(r => r.id === id).status = 'Cancelled'; save(); render();
  },
  delUser(id) {
    if (!confirm('Delete this customer and cancel their bookings?')) return;
    db.reservations.filter(r => r.userId === id).forEach(r => r.status = 'Cancelled');
    db.users = db.users.filter(u => u.id !== id); save(); render();
  },
  editFaq(id) {
    const f = db.faqs.find(x => x.id === id) || {q:'',keys:'',a:''};
    editor(id ? 'Edit FAQ' : 'Add FAQ', 'faq', id, field('Question','q','text',f.q) +
      field('Keywords (comma separated)','keys','text',f.keys) + field('Answer','a','text',f.a));
  },
  delFaq(id) { if (confirm('Delete this FAQ?')) { db.faqs = db.faqs.filter(f => f.id !== id); save(); render(); } }
};

/* ---------- CHATBOT (rule-based keyword matching) ---------- */
const clean = t => ' ' + t.toLowerCase().replace(/-/g,'').replace(/[^a-z0-9]+/g,' ').trim() + ' ';
function answer(text) {
  const q = clean(text);
  if (/ (thanks|thank you|asante) /.test(q))
    return "You're most welcome! Thank you for choosing Sunset Haven Resort. We look forward to hosting you.";
  // The keyword that appears first in the question wins ("cancel my booking" -> cancel)
  let best = null, first = Infinity;
  for (const f of db.faqs) {
    if (clean(f.q) === q) return f.a;
    for (const k of f.keys.split(',').filter(k => k.trim())) {
      const at = q.indexOf(clean(k).trimEnd());
      if (at >= 0 && at < first) { first = at; best = f; }
    }
  }
  return best ? best.a : "Sorry, I don't have an answer for that. Please contact the resort on 0700 000 000.";
}
function say(text, mine) {
  const el = document.createElement('div');
  el.className = 'msg' + (mine ? ' me' : '');
  el.textContent = text;
  $('#chatLog').append(el);
  $('#chatLog').scrollTop = $('#chatLog').scrollHeight;
}

/* ---------- EVENTS ---------- */
document.addEventListener('click', e => {
  const p = e.target.closest('[data-page]'), a = e.target.closest('[data-act]');
  if (p) go(p.dataset.page);
  if (a) actions[a.dataset.act](Number(a.dataset.id) || null);
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  if (f.id === 'chatForm') {
    const text = $('#chatInput').value.trim();
    if (text) { say(text, true); say(answer(text)); $('#chatInput').value = ''; }
    return;
  }
  forms[f.dataset.form](Object.fromEntries(new FormData(f)), Number(f.dataset.id) || null);
});
$('#chatBtn').onclick = () => {
  const c = $('#chat');
  c.style.display = c.style.display === 'block' ? 'none' : 'block';
  if (!$('#chatLog').children.length) say('Hello! Ask me about rooms, prices, check-in times or booking.');
};

render();
