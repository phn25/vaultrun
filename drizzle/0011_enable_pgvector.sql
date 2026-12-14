-- Custom SQL migration file, put your code below! --
-- Switch on pgvector: lets Postgres store embeddings (lists of numbers) and search by meaning
CREATE EXTENSION IF NOT EXISTS vector;