create table if not exists documents (
  id uuid primary key,
  owner varchar(32) not null,
  title varchar(120) not null,
  content text not null,
  revision integer not null default 1,
  edited timestamptz not null default now()
);
create index if not exists documents_owner on documents(owner, edited desc);
create table if not exists grants_doc (
  document uuid references documents(id) on delete cascade,
  recipient varchar(32) not null,
  primary key (document, recipient)
);
