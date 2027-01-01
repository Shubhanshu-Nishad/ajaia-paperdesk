create table if not exists documents (
  id uuid primary key,
  owner varchar(32) not null,
  title varchar(120) not null,
  content text not null,
  revision integer not null default 1,
  edited timestamptz not null default now()
);
alter table documents add column if not exists deleted_at timestamptz;
create index if not exists documents_owner on documents(owner, edited desc);
create table if not exists grants_doc (
  document uuid references documents(id) on delete cascade,
  recipient varchar(32) not null,
  primary key (document, recipient)
);
create table if not exists document_comments (
  id uuid primary key,
  document uuid references documents(id) on delete cascade,
  author varchar(32) not null,
  body varchar(500) not null,
  created timestamptz not null default now()
);
create index if not exists comments_document on document_comments(document, created);
create table if not exists document_versions (
  id uuid primary key, document uuid references documents(id) on delete cascade,
  editor varchar(32) not null, title varchar(120) not null, content text not null,
  revision integer not null, created timestamptz not null default now()
);
create index if not exists versions_document on document_versions(document, created desc);
