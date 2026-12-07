create table if not exists public.chat_settings (
  id boolean primary key default true check (id),
  owner_id uuid unique references auth.users (id) on delete set null
);

insert into public.chat_settings (id)
values (true)
on conflict (id) do nothing;

create table if not exists public.chat_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9_]{3,24}$'),
  bio text not null default '' check (length(bio) <= 280),
  created_at timestamptz not null default now()
);

create table if not exists public.chat_login_lookup (
  user_id uuid primary key references auth.users (id) on delete cascade,
  username_key text not null unique,
  auth_email text not null unique
);

alter table public.chat_profiles
  add column if not exists bio text not null default '';
alter table public.chat_profiles
  drop constraint if exists chat_profiles_bio_check;
alter table public.chat_profiles
  add constraint chat_profiles_bio_check check (length(bio) <= 280);

create unique index if not exists chat_profiles_username_lower_key
  on public.chat_profiles (lower(username));

create table if not exists public.chat_channels (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name ~ '^[A-Za-z0-9_-]{1,32}$'),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index if not exists chat_channels_name_lower_key
  on public.chat_channels (lower(name));

create table if not exists public.chat_friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.chat_profiles (id) on delete cascade,
  addressee_id uuid not null references public.chat_profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  check (requester_id <> addressee_id),
  unique (requester_id, addressee_id)
);

create unique index if not exists chat_friendships_pair_key
  on public.chat_friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));

create table if not exists public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('dm', 'group')),
  name text,
  created_by uuid not null references public.chat_profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (
    (kind = 'dm' and name is null)
    or (kind = 'group' and name is not null and length(trim(name)) between 1 and 48)
  )
);

create table if not exists public.chat_conversation_members (
  conversation_id uuid not null references public.chat_conversations (id) on delete cascade,
  user_id uuid not null references public.chat_profiles (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create index if not exists chat_conversation_members_user_idx
  on public.chat_conversation_members (user_id, conversation_id);

create table if not exists public.chat_messages (
  id bigint generated always as identity primary key,
  channel_id uuid references public.chat_channels (id) on delete cascade,
  conversation_id uuid references public.chat_conversations (id) on delete cascade,
  user_id uuid not null references public.chat_profiles (id) on delete cascade,
  body text,
  gif_url text,
  gif_alt text,
  created_at timestamptz not null default now()
);

alter table public.chat_messages
  add column if not exists conversation_id uuid references public.chat_conversations (id) on delete cascade,
  add column if not exists gif_url text,
  add column if not exists gif_alt text;
alter table public.chat_messages alter column channel_id drop not null;
alter table public.chat_messages alter column body drop not null;
alter table public.chat_messages drop constraint if exists chat_messages_body_check;
alter table public.chat_messages drop constraint if exists chat_messages_content_check;
alter table public.chat_messages drop constraint if exists chat_messages_location_check;
alter table public.chat_messages add constraint chat_messages_location_check
  check (
    (channel_id is not null and conversation_id is null)
    or (channel_id is null and conversation_id is not null)
  );
alter table public.chat_messages add constraint chat_messages_content_check
  check (
    (gif_url is null and coalesce(length(trim(body)), 0) between 1 and 1000)
    or (
      gif_url is not null
      and gif_url ~ '^https://media[0-9]+\.giphy\.com/media/[A-Za-z0-9_-]+/.+\.gif([?].*)?$'
      and length(coalesce(body, '')) <= 1000
      and length(coalesce(gif_alt, '')) <= 180
    )
  );

create index if not exists chat_messages_channel_created_idx
  on public.chat_messages (channel_id, created_at);
create index if not exists chat_messages_conversation_created_idx
  on public.chat_messages (conversation_id, created_at);

create table if not exists public.chat_bans (
  user_id uuid primary key references public.chat_profiles (id) on delete cascade,
  banned_by uuid not null references auth.users (id),
  reason text not null default '',
  duration_minutes integer,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.chat_bans
  add column if not exists reason text not null default '',
  add column if not exists duration_minutes integer,
  add column if not exists expires_at timestamptz;

create table if not exists public.chat_mutes (
  user_id uuid primary key references public.chat_profiles (id) on delete cascade,
  muted_by uuid not null references auth.users (id),
  reason text not null,
  duration_minutes integer,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.chat_moderation_logs (
  id bigint generated always as identity primary key,
  action text not null check (action in ('ban', 'unban', 'mute', 'unmute', 'warn')),
  target_user_id uuid references auth.users (id) on delete set null,
  target_username text not null,
  moderator_id uuid references auth.users (id) on delete set null,
  moderator_username text not null,
  reason text not null,
  duration_minutes integer,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists chat_moderation_logs_created_idx
  on public.chat_moderation_logs (created_at desc);

create or replace function public.chat_is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.chat_settings
    where id = true and owner_id = auth.uid()
  );
$$;

create or replace function public.chat_is_banned()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.chat_bans
    where user_id = auth.uid()
      and (expires_at is null or expires_at > now())
  );
$$;

create or replace function public.chat_is_muted()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.chat_mutes
    where user_id = auth.uid()
      and (expires_at is null or expires_at > now())
  );
$$;

create or replace function public.chat_moderate_user(
  p_target_user uuid,
  p_action text,
  p_reason text,
  p_duration_minutes integer default null
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_id uuid := auth.uid();
  actor_username text;
  target_username text;
  clean_reason text := trim(coalesce(p_reason, ''));
  action_expiry timestamptz;
  log_id bigint;
begin
  if actor_id is null or p_target_user is null or p_action is null then
    raise exception 'A signed-in moderator, target member, and action are required.';
  end if;
  if not public.chat_is_owner() then
    raise exception 'Only the chat owner can moderate members.';
  end if;
  if p_action not in ('ban', 'unban', 'mute', 'unmute', 'warn') then
    raise exception 'Unsupported moderation action.';
  end if;
  if p_target_user = actor_id then
    raise exception 'You cannot moderate your own account.';
  end if;
  if length(clean_reason) < 1 or length(clean_reason) > 500 then
    raise exception 'Enter a reason of 1 to 500 characters.';
  end if;
  if p_action in ('ban', 'mute') then
    if p_duration_minutes is not null
      and (p_duration_minutes < 1 or p_duration_minutes > 525600) then
      raise exception 'Duration must be between 1 minute and 1 year, or empty for permanent.';
    end if;
  elsif p_duration_minutes is not null then
    raise exception 'Duration only applies to bans and mutes.';
  end if;

  select username into target_username
  from public.chat_profiles
  where id = p_target_user;
  if target_username is null then
    raise exception 'That chat member does not exist.';
  end if;
  select username into actor_username
  from public.chat_profiles
  where id = actor_id;

  if p_duration_minutes is not null then
    action_expiry := now() + make_interval(mins => p_duration_minutes);
  end if;

  case p_action
    when 'ban' then
      insert into public.chat_bans (user_id, banned_by, reason, duration_minutes, expires_at)
      values (p_target_user, actor_id, clean_reason, p_duration_minutes, action_expiry)
      on conflict (user_id) do update
      set banned_by = excluded.banned_by,
          reason = excluded.reason,
          duration_minutes = excluded.duration_minutes,
          expires_at = excluded.expires_at,
          created_at = now();
    when 'unban' then
      delete from public.chat_bans where user_id = p_target_user;
      if not found then
        raise exception 'That member does not have a ban to remove.';
      end if;
    when 'mute' then
      insert into public.chat_mutes (user_id, muted_by, reason, duration_minutes, expires_at)
      values (p_target_user, actor_id, clean_reason, p_duration_minutes, action_expiry)
      on conflict (user_id) do update
      set muted_by = excluded.muted_by,
          reason = excluded.reason,
          duration_minutes = excluded.duration_minutes,
          expires_at = excluded.expires_at,
          created_at = now();
    when 'unmute' then
      delete from public.chat_mutes where user_id = p_target_user;
      if not found then
        raise exception 'That member does not have a mute to remove.';
      end if;
    when 'warn' then
      null;
  end case;

  insert into public.chat_moderation_logs (
    action, target_user_id, target_username, moderator_id, moderator_username,
    reason, duration_minutes, expires_at
  ) values (
    p_action, p_target_user, target_username, actor_id, coalesce(actor_username, 'Owner'),
    clean_reason, p_duration_minutes, action_expiry
  )
  returning id into log_id;
  return log_id;
end;
$$;

create or replace function public.chat_are_friends(first_user uuid, second_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.chat_friendships
    where status = 'accepted'
      and (
        (requester_id = first_user and addressee_id = second_user)
        or (requester_id = second_user and addressee_id = first_user)
      )
  );
$$;

create or replace function public.chat_is_conversation_member(target_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.chat_conversation_members
    where conversation_id = target_conversation and user_id = auth.uid()
  );
$$;

create or replace function public.chat_can_chat(target_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.chat_conversations as conversation
    where conversation.id = target_conversation
      and public.chat_is_conversation_member(conversation.id)
      and not public.chat_is_banned()
      and (
        conversation.kind = 'group'
        or exists (
          select 1
          from public.chat_conversation_members as member
          where member.conversation_id = conversation.id
            and member.user_id <> auth.uid()
            and public.chat_are_friends(auth.uid(), member.user_id)
        )
      )
  );
$$;

create or replace function public.chat_can_add_conversation_member(target_conversation uuid, target_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.chat_conversations as conversation
    where conversation.id = target_conversation
      and conversation.created_by = auth.uid()
      and not public.chat_is_banned()
      and (
        target_user = auth.uid()
        or (
          public.chat_are_friends(auth.uid(), target_user)
          and (
            conversation.kind = 'group'
            or (
              conversation.kind = 'dm'
              and not exists (
                select 1 from public.chat_conversation_members as member
                where member.conversation_id = conversation.id
                  and member.user_id <> auth.uid()
              )
            )
          )
        )
      )
  );
$$;

create or replace function public.chat_limit_dm_members()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  conversation_kind text;
  member_count integer;
begin
  select kind into conversation_kind
  from public.chat_conversations
  where id = new.conversation_id;

  if conversation_kind = 'dm' then
    select count(*) into member_count
    from public.chat_conversation_members
    where conversation_id = new.conversation_id;
    if member_count >= 2 then
      raise exception 'Direct messages can only have two participants.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists chat_limit_dm_members_trigger on public.chat_conversation_members;
create trigger chat_limit_dm_members_trigger
before insert on public.chat_conversation_members
for each row execute function public.chat_limit_dm_members();

create or replace function public.chat_protect_owner_name()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  configured_owner uuid;
begin
  select owner_id into configured_owner
  from public.chat_settings
  where id = true;

  if lower(new.username) = 'steezy'
    and configured_owner is not null
    and new.id <> configured_owner then
    raise exception 'That username is reserved.';
  end if;

  if new.id = configured_owner and new.username <> 'Steezy' then
    raise exception 'The owner username must remain Steezy.';
  end if;
  return new;
end;
$$;

drop trigger if exists chat_profiles_protect_owner_name on public.chat_profiles;
create trigger chat_profiles_protect_owner_name
before insert or update of username on public.chat_profiles
for each row execute function public.chat_protect_owner_name();

create or replace function public.chat_create_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_username text;
  requested_bio text;
begin
  requested_username := coalesce(new.raw_user_meta_data ->> 'username', '');
  requested_bio := trim(coalesce(new.raw_user_meta_data ->> 'bio', ''));
  if requested_username !~ '^[A-Za-z0-9_]{3,24}$' then
    raise exception 'Username must be 3 to 24 letters, numbers, or underscores.';
  end if;
  if length(requested_bio) > 280 then
    raise exception 'Bio must be 280 characters or fewer.';
  end if;
  insert into public.chat_profiles (id, username, bio)
  values (new.id, requested_username, requested_bio);
  insert into public.chat_login_lookup (user_id, username_key, auth_email)
  values (
    new.id,
    lower(requested_username),
    lower(trim(new.email))
  );
  return new;
end;
$$;

drop trigger if exists chat_auth_user_created on auth.users;
create trigger chat_auth_user_created
after insert on auth.users
for each row execute function public.chat_create_profile();

insert into public.chat_profiles (id, username, bio)
select
  auth_user.id,
  auth_user.raw_user_meta_data ->> 'username',
  trim(coalesce(auth_user.raw_user_meta_data ->> 'bio', ''))
from auth.users as auth_user
where coalesce(auth_user.raw_user_meta_data ->> 'username', '') ~ '^[A-Za-z0-9_]{3,24}$'
  and length(trim(coalesce(auth_user.raw_user_meta_data ->> 'bio', ''))) <= 280
  and (
    lower(auth_user.raw_user_meta_data ->> 'username') <> 'steezy'
    or exists (
      select 1 from public.chat_settings as settings
      where settings.id = true and (settings.owner_id is null or settings.owner_id = auth_user.id)
    )
  )
on conflict do nothing;

insert into public.chat_login_lookup (user_id, username_key, auth_email)
select
  auth_user.id,
  lower(profile.username),
  lower(trim(auth_user.email))
from auth.users as auth_user
join public.chat_profiles as profile on profile.id = auth_user.id
where auth_user.email is not null
on conflict do nothing;

insert into public.chat_channels (name)
values ('general')
on conflict do nothing;

alter table public.chat_settings enable row level security;
alter table public.chat_profiles enable row level security;
alter table public.chat_login_lookup enable row level security;
alter table public.chat_channels enable row level security;
alter table public.chat_friendships enable row level security;
alter table public.chat_conversations enable row level security;
alter table public.chat_conversation_members enable row level security;
alter table public.chat_messages enable row level security;
alter table public.chat_bans enable row level security;
alter table public.chat_mutes enable row level security;
alter table public.chat_moderation_logs enable row level security;

revoke all on public.chat_settings, public.chat_profiles, public.chat_channels,
  public.chat_friendships, public.chat_conversations, public.chat_conversation_members,
  public.chat_messages, public.chat_bans, public.chat_mutes, public.chat_moderation_logs
  from anon, authenticated;
revoke all on public.chat_login_lookup from public, anon, authenticated;
grant select on public.chat_login_lookup to service_role;
grant select on public.chat_settings to authenticated;
grant select, update on public.chat_profiles to authenticated;
grant select, insert, delete on public.chat_channels to authenticated;
grant select, insert on public.chat_friendships to authenticated;
grant update (status), delete on public.chat_friendships to authenticated;
grant select, insert on public.chat_conversations to authenticated;
grant select, insert on public.chat_conversation_members to authenticated;
grant select, insert on public.chat_messages to authenticated;
grant select on public.chat_bans, public.chat_mutes, public.chat_moderation_logs to authenticated;
grant usage, select on sequence public.chat_messages_id_seq to authenticated;
grant usage, select on sequence public.chat_moderation_logs_id_seq to authenticated;
revoke all on function public.chat_moderate_user(uuid, text, text, integer) from public, anon;
grant execute on function public.chat_moderate_user(uuid, text, text, integer) to authenticated;

drop policy if exists "Signed-in users can read chat settings" on public.chat_settings;
create policy "Signed-in users can read chat settings"
on public.chat_settings for select to authenticated using (true);

drop policy if exists "Signed-in users can read profiles" on public.chat_profiles;
create policy "Signed-in users can read profiles"
on public.chat_profiles for select to authenticated using (true);
drop policy if exists "Users can update their own profile" on public.chat_profiles;
create policy "Users can update their own profile"
on public.chat_profiles for update to authenticated
using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "Signed-in users can read channels" on public.chat_channels;
create policy "Signed-in users can read channels"
on public.chat_channels for select to authenticated
using (not public.chat_is_banned());
drop policy if exists "Owner can create channels" on public.chat_channels;
create policy "Owner can create channels"
on public.chat_channels for insert to authenticated
with check (public.chat_is_owner());
drop policy if exists "Owner can delete channels" on public.chat_channels;
create policy "Owner can delete channels"
on public.chat_channels for delete to authenticated
using (public.chat_is_owner());

drop policy if exists "Users can read their friend requests" on public.chat_friendships;
create policy "Users can read their friend requests"
on public.chat_friendships for select to authenticated
using (requester_id = auth.uid() or addressee_id = auth.uid());
drop policy if exists "Users can send friend requests" on public.chat_friendships;
create policy "Users can send friend requests"
on public.chat_friendships for insert to authenticated
with check (
  requester_id = auth.uid()
  and status = 'pending'
  and not public.chat_is_banned()
);
drop policy if exists "Recipients can accept friend requests" on public.chat_friendships;
create policy "Recipients can accept friend requests"
on public.chat_friendships for update to authenticated
using (addressee_id = auth.uid() and status = 'pending')
with check (addressee_id = auth.uid() and status = 'accepted');
drop policy if exists "Recipients can decline friend requests" on public.chat_friendships;
create policy "Recipients can decline friend requests"
on public.chat_friendships for delete to authenticated
using (addressee_id = auth.uid() and status = 'pending');
drop policy if exists "Users can cancel requests or unadd friends" on public.chat_friendships;
create policy "Users can cancel requests or unadd friends"
on public.chat_friendships for delete to authenticated
using (
  (requester_id = auth.uid() and status = 'pending')
  or (
    status = 'accepted'
    and (requester_id = auth.uid() or addressee_id = auth.uid())
  )
);

drop policy if exists "Members can read their conversations" on public.chat_conversations;
create policy "Members can read their conversations"
on public.chat_conversations for select to authenticated
using (
  not public.chat_is_banned()
  and (created_by = auth.uid() or public.chat_can_chat(id))
);
drop policy if exists "Users can create conversations" on public.chat_conversations;
create policy "Users can create conversations"
on public.chat_conversations for insert to authenticated
with check (created_by = auth.uid() and not public.chat_is_banned());

drop policy if exists "Members can read conversation membership" on public.chat_conversation_members;
create policy "Members can read conversation membership"
on public.chat_conversation_members for select to authenticated
using (public.chat_is_conversation_member(conversation_id) and not public.chat_is_banned());
drop policy if exists "Conversation creators can add members" on public.chat_conversation_members;
create policy "Conversation creators can add members"
on public.chat_conversation_members for insert to authenticated
with check (public.chat_can_add_conversation_member(conversation_id, user_id));

drop policy if exists "Signed-in users can read messages" on public.chat_messages;
drop policy if exists "Unbanned users can send their own messages" on public.chat_messages;
drop policy if exists "Members can read messages in their channels or conversations" on public.chat_messages;
create policy "Members can read messages in their channels or conversations"
on public.chat_messages for select to authenticated
using (
  not public.chat_is_banned()
  and (
    (channel_id is not null and conversation_id is null)
    or (conversation_id is not null and public.chat_can_chat(conversation_id))
  )
);
drop policy if exists "Users can send messages in their channels or conversations" on public.chat_messages;
create policy "Users can send messages in their channels or conversations"
on public.chat_messages for insert to authenticated
with check (
  user_id = auth.uid()
  and not public.chat_is_banned()
  and not public.chat_is_muted()
  and (
    (channel_id is not null and conversation_id is null)
    or (
      conversation_id is not null
      and public.chat_can_chat(conversation_id)
    )
  )
);

drop policy if exists "Users can see their own ban and owner can see all bans" on public.chat_bans;
create policy "Users can see their own ban and owner can see all bans"
on public.chat_bans for select to authenticated
using (user_id = auth.uid() or public.chat_is_owner());
drop policy if exists "Users can see their own mute and owner can see all mutes" on public.chat_mutes;
create policy "Users can see their own mute and owner can see all mutes"
on public.chat_mutes for select to authenticated
using (user_id = auth.uid() or public.chat_is_owner());
drop policy if exists "Signed-in users can read moderation history" on public.chat_moderation_logs;
create policy "Signed-in users can read moderation history"
on public.chat_moderation_logs for select to authenticated
using (not public.chat_is_banned());

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'chat_messages',
    'chat_channels',
    'chat_bans',
    'chat_mutes',
    'chat_moderation_logs',
    'chat_friendships',
    'chat_conversations',
    'chat_conversation_members'
  ]
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = table_name
    ) then
      execute format('alter publication supabase_realtime add table public.%I', table_name);
    end if;
  end loop;
end;
$$;
