// ===================== CONFIGURAÇÕES INICIAIS =====================
const db = require('./database');
require('dotenv').config();
const path = require("path");
const http = require("http");
const express = require("express");
const bodyParser = require('body-parser');
const mercadopago = require('mercadopago');
const cors = require('cors');

const app = express();

// ===================== MIDDLEWARES =====================
app.use(cors());
app.use(bodyParser.json());

// Servir arquivos estáticos (CSS, JS, imagens)
app.use(express.static(path.join(__dirname, 'public')));

// ===================== CONFIGURAÇÃO MERCADO PAGO =====================
mercadopago.configurations = { access_token: process.env.MP_ACCESS_TOKEN };

// ===================== CARRINHO DE COMPRAS (EM MEMÓRIA) =====================
let carrinho = [];

// ===================== ROTAS DE USUÁRIO =====================
app.post('/cadastro', (req, res) => {
  const { nome, email, senha } = req.body;

  db.run(
    'INSERT INTO users (nome, email, senha) VALUES (?, ?, ?)',
    [nome, email, senha],
    function (err) {
      if (err) return res.status(500).json({ error: 'Erro ao cadastrar usuário' });
      res.json({ success: true, id: this.lastID });
    }
  );
});

// ===================== CARRINHO DE COMPRAS =====================
app.post('/carrinho/add', (req, res) => {
  const { cursoId, title, price, qty } = req.body;
  const item = { id: cursoId, title, unit_price: price, quantity: qty || 1 };
  carrinho.push(item);
  res.json({ carrinho });
});

app.post('/carrinho/remove', (req, res) => {
  const { cursoId } = req.body;
  carrinho = carrinho.filter(c => c.id !== cursoId);
  res.json({ carrinho });
});

app.get('/carrinho', (req, res) => {
  res.json({ carrinho });
});

// ===================== ADICIONADO: INSCRIÇÃO E PAGAMENTO NO SQLITE =====================
app.post('/inscricao', (req, res) => {
  const { user_id, curso_id } = req.body;

  db.run(
    'INSERT INTO inscricoes (user_id, curso_id) VALUES (?, ?)',
    [user_id, curso_id],
    function(err) {
      if (err) return res.status(500).json({ error: 'Erro ao criar inscrição', details: err.message });
      res.json({ success: true, inscricao_id: this.lastID });
    }
  );
});

app.delete('/inscricao/:id', (req, res) => {
  const { id } = req.params;
  db.run(
    'DELETE FROM inscricoes WHERE id = ?',
    [id],
    function(err) {
      if (err) return res.status(500).json({ error: 'Erro ao remover inscrição', details: err.message });
      res.json({ success: true, removed: this.changes });
    }
  );
});

// ===================== ENDPOINT DE PAGAMENTO =====================
app.post('/create-preference', async (req, res) => {
  try {
    const items = carrinho;
    if (!items || items.length === 0) {
      return res.status(400).json({ error: 'Carrinho vazio' });
    }

    const preference = {
      items: items.map(it => ({
        title: it.title,
        unit_price: Number(it.unit_price) || 0,
        quantity: Number(it.quantity) || 1,
        currency_id: 'BRL'
      })),
      back_urls: {
        success: process.env.BACK_URL_SUCCESS || 'https://seusite.com/pago/sucesso',
        failure: process.env.BACK_URL_FAILURE || 'https://seusite.com/pago/erro',
        pending: process.env.BACK_URL_PENDING || 'https://seusite.com/pago/pending'
      },
      auto_return: 'approved',
      external_reference: 'order_' + Date.now()
    };

    const response = await mercadopago.preferences.create(preference);
    res.json({ init_point: response.body.init_point, sandbox_init_point: response.body.sandbox_init_point });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao criar preferência', details: err.message });
  }
});

// ===================== WEBHOOK DE PAGAMENTOS =====================
app.post('/webhook/mp', (req, res) => {
  console.log('WebHook recebido', req.body);
  // Aqui você pode consultar a API do Mercado Pago e atualizar o status da compra no SQLite
  res.sendStatus(200);
});

// ===================== ROTAS DE PÁGINAS =====================
app.get('/home', (req, res) => res.sendFile(path.join(__dirname, 'public', 'home.html')));
app.get('/cadastro', (req, res) => res.sendFile(path.join(__dirname, 'public', 'cadastro.html')));
app.get('/login', (req, res) => res.sendFile(path.join(__dirname, 'public', 'login.html')));
app.get('/dashboard', (req, res) => res.sendFile(path.join(__dirname, 'public', 'dashboard.html')));
app.get('/perfil', (req, res) => res.sendFile(path.join(__dirname, 'public', 'perfil.html')));
app.get('/portfolio', (req, res) => res.sendFile(path.join(__dirname, 'public', 'portfolio.html')));
app.get('/servicos', (req, res) => res.sendFile(path.join(__dirname, 'public', 'servicos.html')));
app.get('/orcamentos', (req, res) => res.sendFile(path.join(__dirname, 'public', 'orcamentos.html')));
app.get('/cursos', (req, res) => res.sendFile(path.join(__dirname, 'public', 'cursos.html')));
app.get('/inscri-cursos', (req, res) => res.sendFile(path.join(__dirname, 'public', 'inscri-cursos.html')));
app.get('/area-aluno', (req, res) => res.sendFile(path.join(__dirname, 'public', 'area-aluno.html')));
app.get('/detalhes-curso', (req, res) => res.sendFile(path.join(__dirname, 'public', 'detalhes-curso.html')));
app.get('/detalhes-curso', (req, res) => res.sendFile(path.join(__dirname, 'public', 'detalhes-curso.html')));
app.get('/carrinho', (req, res) => res.sendFile(path.join(__dirname, 'public', 'carrinho.html')));

// ===================== INICIALIZAÇÃO DO SERVIDOR =====================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Servidor rodando na porta ${PORT}`));
