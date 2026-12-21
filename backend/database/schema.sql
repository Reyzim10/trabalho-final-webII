CREATE DATABASE IF NOT EXISTS bookmanager
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bookmanager;

CREATE TABLE IF NOT EXISTS usuarios (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  senha VARCHAR(255) NOT NULL,
  perfil ENUM('administrador', 'funcionario') NOT NULL DEFAULT 'funcionario',
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_email (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categorias (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome VARCHAR(100) NOT NULL,
  descricao TEXT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categorias_nome (nome)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS autores (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome VARCHAR(150) NOT NULL,
  nacionalidade VARCHAR(100) NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS livros (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  titulo VARCHAR(255) NOT NULL,
  isbn VARCHAR(20) NULL,
  ano_publicacao SMALLINT UNSIGNED NOT NULL,
  categoria_id INT UNSIGNED NOT NULL,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_livros_isbn (isbn),
  KEY idx_livros_categoria (categoria_id),
  CONSTRAINT fk_livros_categoria
    FOREIGN KEY (categoria_id) REFERENCES categorias (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS livros_autores (
  livro_id INT UNSIGNED NOT NULL,
  autor_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (livro_id, autor_id),
  KEY idx_livros_autores_autor (autor_id),
  CONSTRAINT fk_livros_autores_livro
    FOREIGN KEY (livro_id) REFERENCES livros (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_livros_autores_autor
    FOREIGN KEY (autor_id) REFERENCES autores (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;
