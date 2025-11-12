async function fetchCupcakes(){
  const res = await fetch('/api/cupcakes');
  const data = await res.json();
  const catalog = document.getElementById('catalog');
  catalog.innerHTML = '';
  data.forEach(c => {
    const el = document.createElement('div');
    el.className = 'card-item';
    const img = c.image ? `<img src="${c.image}" alt="${c.name}">` : `<img src="https://picsum.photos/seed/cup${c.id}/200/200" alt="${c.name}">`;
    el.innerHTML = `
      ${img}
      <div class="info">
        <h3><span>${c.name}</span> <span>R$ ${Number(c.price).toFixed(2)}</span></h3>
        <p>${c.description||'<span class="small">Sem descrição</span>'}</p>
        <div class="actions">
          <div class="qty-controls"><button class="btn-ghost" data-action="dec" data-id="${c.id}">-</button><div id="qty-${c.id}">1</div><button class="btn-ghost" data-action="inc" data-id="${c.id}">+</button></div>
          <button data-id="${c.id}" data-name="${c.name}" data-price="${c.price}">Adicionar ao carrinho</button>
        </div>
      </div>
    `;
    catalog.appendChild(el);
  });
  document.querySelectorAll('.qty-controls button').forEach(b=>{
    b.onclick = ()=>{
      const id = b.dataset.id;
      const action = b.dataset.action;
      const el = document.getElementById('qty-'+id);
      let val = parseInt(el.textContent||'1',10);
      if(action==='inc') val++; else val = Math.max(1, val-1);
      el.textContent = val;
    };
  });
  document.querySelectorAll('button[data-id]').forEach(b=>{ if(b.dataset.name){ b.onclick = () => {
      const id = b.dataset.id, name=b.dataset.name, price=Number(b.dataset.price);
      const qty = parseInt(document.getElementById('qty-'+id).textContent||'1',10);
      addToCart({id, name, price, qty});
    }; }
  });
}

function getCart(){ return JSON.parse(localStorage.getItem('cart')||'[]'); }
function saveCart(c){ localStorage.setItem('cart', JSON.stringify(c)); renderCart(); }
function addToCart(item){
  const cart = getCart();
  const found = cart.find(i=>i.id==item.id);
  if(found) found.qty = Number(found.qty) + Number(item.qty); else cart.push(item);
  saveCart(cart);
  toast('Adicionado ao carrinho');
}
function updateQty(id, qty){
  const cart = getCart();
  const item = cart.find(i=>i.id==id);
  if(!item) return;
  item.qty = qty;
  if(item.qty<=0) {
    const idx = cart.findIndex(i=>i.id==id); cart.splice(idx,1);
  }
  saveCart(cart);
}
function renderCart(){
  const el = document.getElementById('cart-items');
  const cart = getCart();
  if(!cart || cart.length===0) el.innerHTML = '<p class="small">Carrinho vazio</p>';
  else {
    el.innerHTML = '';
    cart.forEach(i=>{
      const row = document.createElement('div');
      row.innerHTML = `<div><strong>${i.name}</strong><div class="small">R$ ${Number(i.price).toFixed(2)}</div></div>
        <div style="text-align:right"><div class="qty-controls"><button class="btn-ghost" data-action="dec" data-id="${i.id}">-</button><span id="cart-qty-${i.id}" style="padding:0 8px">${i.qty}</span><button class="btn-ghost" data-action="inc" data-id="${i.id}">+</button></div><div class="small">R$ ${(i.price*i.qty).toFixed(2)}</div></div>`;
      el.appendChild(row);
    });
    document.querySelectorAll('#cart-items .qty-controls button').forEach(b=>{
      b.onclick = ()=>{
        const id = b.dataset.id; const action = b.dataset.action;
        const span = document.getElementById('cart-qty-'+id);
        let v = Number(span.textContent||'1');
        if(action==='inc') v++; else v = Math.max(0, v-1);
        updateQty(id, v);
      };
    });
  }
  const totalEl = document.getElementById('cart-total');
  const total = cart.reduce((s,i)=>s + (i.qty * i.price), 0);
  totalEl.textContent = 'R$ ' + total.toFixed(2);
}

document.getElementById('checkout-btn').onclick = () => {
  const cart = getCart();
  if(!cart || cart.length===0) return alert('Adicione itens ao carrinho antes de finalizar.');
  document.getElementById('checkout').style.display = 'block';
  window.scrollTo(0,9999);
};
document.getElementById('cancel-checkout').onclick = () => {
  document.getElementById('checkout').style.display = 'none';
};

document.getElementById('checkout-form').onsubmit = async (e) => {
  e.preventDefault();
  const data = new FormData(e.target);
  const body = {
    customer_name: data.get('customer_name'),
    street: data.get('street'),
    number: data.get('number'),
    phone: data.get('phone'),
    items: getCart()
  };
  const res = await fetch('/api/orders', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(body)});
  if(res.ok){
    alert('Pedido enviado! Obrigado :)');
    localStorage.removeItem('cart');
    renderCart();
    document.getElementById('checkout').style.display = 'none';
  } else {
    const t = await res.json();
    alert('Erro: '+(t.error||''));
  }
};

function toast(msg){
  let el = document.createElement('div');
  el.textContent = msg; el.style.position='fixed'; el.style.right='20px'; el.style.bottom='20px'; el.style.background='#111'; el.style.color='#fff'; el.style.padding='10px 14px'; el.style.borderRadius='10px'; el.style.boxShadow='0 6px 18px rgba(0,0,0,0.1)'; el.style.zIndex=9999;
  document.body.appendChild(el);
  setTimeout(()=> el.remove(), 1800);
}

fetchCupcakes();
renderCart();
