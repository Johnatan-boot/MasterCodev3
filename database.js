const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Caminho do banco
const dbPath = path.resolve(__dirname, 'db', 'mastercode.db');

// Cria conexão
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) console.error('Erro ao conectar ao banco SQLite:', err.message);
  else console.log('🟢 Banco de dados conectado com sucesso');
});

// Criação das tabelas
db.serialize(() => {
  // Usuários
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      senha TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Cursos
  db.run(`
    CREATE TABLE IF NOT EXISTS cursos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      descricao TEXT,
      preco REAL DEFAULT 0.0,
      duracao TEXT,
      nivel TEXT,
      imagem TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Inscrições (aluno ↔ curso)
  db.run(`
    CREATE TABLE IF NOT EXISTS inscricoes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      curso_id INTEGER NOT NULL,
      status TEXT DEFAULT 'pendente',
      data_inscricao DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id),
      FOREIGN KEY (curso_id) REFERENCES cursos (id)
    );
  `);

  // Pagamentos
  db.run(`
    CREATE TABLE IF NOT EXISTS pagamentos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      inscricao_id INTEGER,
      transaction_id TEXT,
      status TEXT,
      valor REAL,
      metodo TEXT,
      data_pagamento DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (inscricao_id) REFERENCES inscricoes (id)
    );
  `);
});

module.exports = db;
