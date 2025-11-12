// public/admin.js — versão completa v6.1
document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('login-form');
  const loginSection = document.getElementById('login-section');
  const adminPanel = document.getElementById('admin-panel');
  const addForm = document.getElementById('add-cupcake-form');
  const cupcakeList = document.getElementById('cupcake-list');
  const ordersList = document.getElementById('orders-list');

  // ============ LOGIN ============
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(loginForm);
    const password = fd.get('password') || '';
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ password })
    });
    if (res.ok) {
      loginSection.style.display = 'none';
      adminPanel.style.display = 'block';
      loadAdminData();
    } else {
      alert('Senha inválida');
    }
  });

  document.getElementById('logout-btn').onclick = async () => {
    await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' });
    adminPanel.style.display = 'none';
    loginSection.style.display = 'block';
  };

  // ============ ADICIONAR CUPCAKE ============
  addForm.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(addForm);
    const body = {
      name: fd.get('name'),
      description: fd.get('description'),
      price: parseFloat(fd.get('price')),
      image: fd.get('image')
    };
    const res = await fetch('/api/cupcakes', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(body)
    });
    if (res.status === 401) {
      alert('Você precisa estar logado como admin.');
      return;
    }
    if (res.ok) {
      addForm.reset();
      toast('Cupcake adicionado');
      loadAdminData();
    } else {
      const t = await res.json().catch(() => ({ error: 'Erro desconhecido' }));
      alert('Erro: ' + (t.error || 'Erro desconhecido'));
    }
  };

  // ============ CARREGAR DADOS ============
  async function loadAdminData() {
    const cupRes = await fetch('/api/cupcakes', { credentials: 'same-origin' });
    const cupcakes = await cupRes.json();
    renderCupcakes(cupcakes);

    const ordRes = await fetch('/api/admin/orders', { credentials: 'same-origin' });
    if (ordRes.status === 401) {
      alert('Sessão expirada. Faça login novamente.');
      adminPanel.style.display = 'none';
      loginSection.style.display = 'block';
      return;
    }
    const orders = await ordRes.json();
    renderOrders(orders);
  }

  // ============ CUPCAKES ============
  function renderCupcakes(cups) {
    cupcakeList.innerHTML = '';
    cups.forEach(c => {
      const el = document.createElement('div');
      el.className = 'card';
      el.innerHTML = `
        <div style="display:flex;gap:12px;align-items:center">
          <img src="${c.image || 'https://picsum.photos/seed/cupadm' + c.id + '/80/80'}"
               style="width:64px;height:64px;object-fit:cover;border-radius:8px"/>
          <div style="flex:1"><strong>${c.name}</strong><div class="small">R$ ${Number(c.price).toFixed(2)}</div></div>
          <div style="display:flex;flex-direction:column;gap:8px">
            <button class="edit btn-ghost" data-id="${c.id}">Editar</button>
            <button class="del btn-ghost" data-id="${c.id}">Excluir</button>
          </div>
        </div>`;
      cupcakeList.appendChild(el);
    });

    document.querySelectorAll('.del').forEach(b => {
      b.onclick = async () => {
        if (!confirm('Excluir?')) return;
        const id = b.dataset.id;
        const res = await fetch('/api/cupcakes/' + id, {
          method: 'DELETE',
          credentials: 'same-origin'
        });
        if (res.ok) loadAdminData();
        else alert('Erro ao excluir');
      };
    });

    document.querySelectorAll('.edit').forEach(b => {
      b.onclick = async () => {
        const id = b.dataset.id;
        const c = cups.find(x => x.id == id);
        if (!c) return alert('Item não encontrado');
        openEditModal(c);
      };
    });
  }

  // ============ MODAL DE EDIÇÃO ============
  function openEditModal(cupcake) {
    const back = document.createElement('div');
    back.className = 'modal-backdrop';
    back.id = 'modal-backdrop';
    back.innerHTML = `
      <div class="modal">
        <h3>Editar Cupcake</h3>
        <form id="edit-cupcake-form">
          <input name="name" placeholder="Nome" required value="${escapeHtml(cupcake.name)}" />
          <input name="price" placeholder="Preço" required value="${cupcake.price}" />
          <input name="image" placeholder="URL da imagem (opcional)" value="${escapeHtml(cupcake.image || '')}" />
          <textarea name="description" placeholder="Descrição">${escapeHtml(cupcake.description || '')}</textarea>
          <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px">
            <button type="button" id="cancel-edit">Cancelar</button>
            <button type="submit">Salvar</button>
          </div>
        </form>
      </div>`;
    document.body.appendChild(back);

    document.getElementById('cancel-edit').onclick = closeEditModal;
    document.getElementById('edit-cupcake-form').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const body = {
        name: fd.get('name'),
        description: fd.get('description'),
        price: parseFloat(fd.get('price')),
        image: fd.get('image')
      };
      const res = await fetch('/api/cupcakes/' + cupcake.id, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(body)
      });
      if (res.ok) {
        toast('Atualizado');
        closeEditModal();
        loadAdminData();
      } else alert('Erro ao atualizar');
    };
  }

  function closeEditModal() {
    const b = document.getElementById('modal-backdrop');
    if (b) b.remove();
  }

  // Helper pra evitar erros HTML
  function escapeHtml(str) {
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  // ============ PEDIDOS ============
  function renderOrders(orders) {
    ordersList.innerHTML = '';
    orders.forEach(o => {
      const el = document.createElement('div');
      el.className = 'card status-' + (o.status || 'novo');
      el.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div><strong>Pedido #${o.id}</strong> — ${o.customer_name}
            <div class="small">${o.created_at || ''}</div>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <div class="small">Status: <strong id="status-${o.id}">${o.status || 'novo'}</strong></div>
            <button class="toggle-details btn-ghost" data-id="${o.id}">Detalhes</button>
          </div>
        </div>
        <div id="details-${o.id}" class="order-details" style="display:none;">
          <div class="small">Telefone: ${o.phone} | Endereço: ${o.street}, ${o.number}</div>
          <div class="small">Itens: ${o.items.map(i => i.name + ' x' + i.qty).join(', ')}</div>
          <div style="margin-top:8px;display:flex;gap:8px;align-items:center">
            <label for="select-${o.id}" class="small">Classificar:</label>
            <select id="select-${o.id}" data-id="${o.id}">
              <option value="novo">Novo</option>
              <option value="em_preparo">Em preparo</option>
              <option value="enviado">Enviado</option>
              <option value="concluido">Concluído</option>
            </select>
            <button class="save-status btn-ghost" data-id="${o.id}">Salvar</button>
          </div>
        </div>`;
      ordersList.appendChild(el);
      setTimeout(() => {
        const sel = document.getElementById('select-' + o.id);
        if (sel) sel.value = o.status || 'novo';
      }, 10);
    });

    document.querySelectorAll('.toggle-details').forEach(b => {
      b.onclick = () => {
        const det = document.getElementById('details-' + b.dataset.id);
        det.style.display = det.style.display === 'none' ? 'block' : 'none';
      };
    });

    document.querySelectorAll('.save-status').forEach(b => {
      b.onclick = async () => {
        const id = b.dataset.id;
        const sel = document.getElementById('select-' + id);
        const status = sel.value;
        const res = await fetch('/api/admin/orders/' + id, {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ status })
        });
        if (res.ok) {
          document.getElementById('status-' + id).textContent = status;
          const parent = b.closest('.card');
          parent.className = 'card status-' + status;
          toast('Status atualizado');
        } else alert('Erro ao atualizar status');
      };
    });
  }

  function toast(msg) {
    let el = document.createElement('div');
    el.textContent = msg;
    el.style.position = 'fixed';
    el.style.right = '20px';
    el.style.bottom = '20px';
    el.style.background = '#111';
    el.style.color = '#fff';
    el.style.padding = '10px 14px';
    el.style.borderRadius = '10px';
    el.style.boxShadow = '0 6px 18px rgba(0,0,0,0.1)';
    el.style.zIndex = 9999;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1600);
  }
});
