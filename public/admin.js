const loginForm = document.getElementById('login-form');
const loginSection = document.getElementById('login-section');
const adminPanel = document.getElementById('admin-panel');
const addForm = document.getElementById('add-cupcake-form');
const cupcakeList = document.getElementById('cupcake-list');
const ordersList = document.getElementById('orders-list');

loginForm.onsubmit = async (e) => {
  e.preventDefault();
  const fd = new FormData(loginForm);
  const res = await fetch('/api/admin/login', {method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({password: fd.get('password')})});
  if(res.ok){
    loginSection.style.display='none';
    adminPanel.style.display='block';
    loadAdminData();
  } else {
    alert('Senha inválida');
  }
};

document.getElementById('logout-btn').onclick = async () => {
  await fetch('/api/admin/logout', {method:'POST'});
  adminPanel.style.display='none';
  loginSection.style.display='block';
};

addForm.onsubmit = async (e) => {
  e.preventDefault();
  const fd = new FormData(addForm);
  const body = {
    name: fd.get('name'),
    description: fd.get('description'),
    price: parseFloat(fd.get('price')),
    image: fd.get('image')
  };
  const res = await fetch('/api/cupcakes', {method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify(body)});
  if(res.status === 401){
    alert('Você precisa estar logado como admin para adicionar cupcakes.');
    return;
  }
  if(res.ok){
    addForm.reset();
    toast('Cupcake adicionado');
    loadAdminData();
  } else {
    const t = await res.json().catch(()=>({error:'unknown'}));
    alert('Erro: '+(t.error||'Erro desconhecido'));
  }
};

async function loadAdminData(){
  // cupcakes
  const cupRes = await fetch('/api/cupcakes');
  const cupcakes = await cupRes.json();
  renderCupcakes(cupcakes);
  // orders
  const ordRes = await fetch('/api/admin/orders');
  if(ordRes.status===401){ alert('Sessão expirada. Faça login novamente.'); adminPanel.style.display='none'; loginSection.style.display='block'; return; }
  const orders = await ordRes.json();
  renderOrders(orders);
}

function renderCupcakes(cups){
  cupcakeList.innerHTML = '';
  cups.forEach(c=>{
    const el = document.createElement('div');
    el.className='card';
    el.innerHTML = `<div style="display:flex;gap:12px;align-items:center">
      <img src="${c.image||'https://picsum.photos/seed/cupadm'+c.id+'/80/80'}" style="width:64px;height:64px;object-fit:cover;border-radius:8px"/>
      <div style="flex:1"><strong>${c.name}</strong><div class="small">R$ ${Number(c.price).toFixed(2)}</div></div>
      <div style="display:flex;flex-direction:column;gap:8px">
        <button class="edit btn-ghost" data-id="${c.id}">Editar</button>
        <button class="del btn-ghost" data-id="${c.id}">Excluir</button>
      </div>
    </div>`;
    cupcakeList.appendChild(el);
  });
  document.querySelectorAll('.del').forEach(b=>{
    b.onclick = async () => {
      if(!confirm('Excluir?')) return;
      const id = b.dataset.id;
      const res = await fetch('/api/cupcakes/'+id, {method:'DELETE'});
      if(res.ok) loadAdminData();
      else if(res.status===401){ alert('Sessão expirada. Faça login novamente.'); adminPanel.style.display='none'; loginSection.style.display='block'; }
      else alert('erro');
    };
  });
  document.querySelectorAll('.edit').forEach(b=>{
    b.onclick = async () => {
      const id = b.dataset.id;
      const res = await fetch('/api/cupcakes');
      const cups = await res.json();
      const c = cups.find(x=>x.id==id);
      if(!c) return alert('Item não encontrado');
      openEditModal(c);
    };
  });
}

// modal functions
function openEditModal(cupcake){
  // create backdrop
  const back = document.createElement('div');
  back.className = 'modal-backdrop';
  back.id = 'modal-backdrop';
  back.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true">
      <h3>Editar Cupcake</h3>
      <form id="edit-cupcake-form">
        <input name="name" placeholder="Nome" required value="${escapeHtml(cupcake.name)}" />
        <input name="price" placeholder="Preço (ex: 8.50)" required value="${cupcake.price}" />
        <input name="image" placeholder="URL da imagem (opcional)" value="${escapeHtml(cupcake.image||'')}" />
        <textarea name="description" placeholder="Descrição">${escapeHtml(cupcake.description||'')}</textarea>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px">
          <button type="button" id="cancel-edit">Cancelar</button>
          <button type="submit">Salvar</button>
        </div>
      </form>
    </div>`;
  document.body.appendChild(back);
  const form = document.getElementById('edit-cupcake-form');
  document.getElementById('cancel-edit').onclick = () => closeEditModal();
  form.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const body = {
      name: fd.get('name'),
      description: fd.get('description'),
      price: parseFloat(fd.get('price')),
      image: fd.get('image')
    };
    const res = await fetch('/api/cupcakes/'+cupcake.id, {method:'PUT', headers:{'content-type':'application/json'}, body: JSON.stringify(body)});
    if(res.status===401){ alert('Sessão expirada. Faça login novamente.'); closeEditModal(); adminPanel.style.display='none'; loginSection.style.display='block'; return; }
    if(res.ok){ toast('Atualizado'); closeEditModal(); loadAdminData(); }
    else { const t = await res.json().catch(()=>({error:'unknown'})); alert('Erro: '+(t.error||'Erro desconhecido')) }
  };
}

def escapeHtml(s):
    return s
