# Auth e-mail · casadobud (marca + SMTP)

Checklist humano para o critério de aceite 3 do card **Entrada e sessão**: e-mail de recuperação de `casadobud <acesso@falecombud.com.br>`, em português, sem menção ao Supabase, na caixa de entrada (Gmail/Outlook).

O HTML dos templates vive no repo. Em 07/12 os assuntos/corpos PT-BR (recovery, invite, confirmation, magic link) foram aplicados no Auth do projeto `cwruzarryygypeoncbre` via Management API. **SMTP Resend ainda falta** (API key não está na ficha de acessos) — sem isso o remetente continua o mailer default do Supabase.

## Fonte no repo

| Arquivo | Template Auth | Assunto |
| --- | --- | --- |
| `supabase/templates/recovery.html` | Reset password | Redefinir sua senha |
| `supabase/templates/invite.html` | Invite user | Defina sua senha · casadobud |
| `supabase/templates/confirmation.html` | Confirm sign up | Confirme seu e-mail |
| `supabase/templates/magic_link.html` | Magic link | Seu link de acesso |

Figma do reset: [E-mail · Redefinir senha](https://www.figma.com/design/GJJnchVxXHMHu3WaOP4ZYM/casadobud?node-id=207-2) (`207:2`).

Tokens espelhados em `src/styles/tokens.css` (`--email-*`).

## Remetente

- **Nome:** `casadobud`
- **E-mail:** `acesso@falecombud.com.br`
- Domínio: `falecombud.com.br` (Resend + SPF/DKIM/DMARC)

## 1. Resend (humano)

1. Conta Resend com domínio `falecombud.com.br` verificado.
2. Criar API key (só SMTP Auth) e guardar fora do git.
3. Confirmar DNS do domínio (SPF, DKIM; DMARC recomendado) até status *Verified*.

Credenciais SMTP Resend:

| Campo | Valor |
| --- | --- |
| Host | `smtp.resend.com` |
| Port | `465` (SSL) |
| User | `resend` |
| Pass | API key Resend |

## 2. Supabase Auth · SMTP (humano · console)

Projeto alvo: **Bud - MVP** (`cwruzarryygypeoncbre`) — alinhar se a v0 ainda aponta outro ref.

Dashboard → **Authentication** → **Emails** (ou **Notifications** → Email) → **SMTP Settings**:

1. Enable custom SMTP.
2. Sender email: `acesso@falecombud.com.br`
3. Sender name: `casadobud`
4. Host / port / user / pass = Resend (tabela acima).
5. Save.

Management API (alternativa; ainda precisa do token humano):

```bash
# SUPABASE_ACCESS_TOKEN e PROJECT_REF só no ambiente local do operador — nunca no repo.
curl -X PATCH "https://api.supabase.com/v1/projects/$PROJECT_REF/config/auth" \
  -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "external_email_enabled": true,
    "smtp_admin_email": "acesso@falecombud.com.br",
    "smtp_host": "smtp.resend.com",
    "smtp_port": "465",
    "smtp_user": "resend",
    "smtp_pass": "'"$RESEND_API_KEY"'",
    "smtp_sender_name": "casadobud",
    "mailer_otp_exp": 3600
  }'
```

## 3. Supabase Auth · templates (humano · console)

Dashboard → **Authentication** → **Email Templates**. Para cada linha da tabela acima:

1. Abrir o template.
2. Subject = assunto da tabela.
3. Body = conteúdo do `.html` correspondente (copiar o arquivo inteiro).
4. Save.

Confirmar que **não** resta rodapé “Powered by Supabase” nem copy em inglês.

## 4. Validade do link e rate limit

- Recovery / OTP: **1 hora** → `otp_expiry = 3600` no `config.toml` local / `mailer_otp_exp = 3600` no projeto hospedado (Auth → Email → Email OTP expiration, ou Management API acima).
- Reenvio na UI: cooldown **60 s** (front). O Auth também limita frequência de e-mail; se o SMTP rate limit estiver baixo após ativar custom SMTP, subir em **Authentication → Rate Limits** (padrão pós-SMTP costuma ser ~30/h até ajuste).

## 5. Redirect URLs

Site URL / Additional Redirect URLs devem incluir a origem da casadobud e:

- `…/redefinir` (recovery)
- `…/primeiro-acesso` (invite / primeiro acesso)

O front chama `resetPasswordForEmail` com `redirectTo` = origem + `/redefinir`.

## 6. Local (CLI)

`supabase/config.toml` aponta `content_path` dos templates e `otp_exp = 3600`. SMTP custom **não** vai no git (segredo). Local usa Mailpit; produção depende dos passos 1–3.

```bash
supabase stop && supabase start
```

## 7. Verificação de aceite

1. Pedir “Esqueci minha senha” com conta real.
2. Conferir From: `casadobud <acesso@falecombud.com.br>`, assunto **Redefinir sua senha**, PT-BR, layout próximo ao Figma, sem “Supabase”.
3. Caixa de entrada (não spam) em Gmail e Outlook.
4. Link expira em 1 h; segundo uso falha → tela “Link expirado”.
5. “Reenviar” gera novo e-mail, toast “Link reenviado”, botão bloqueado 60 s.

## Fora do escopo deste checklist

- E-mail de primeiro acesso do psicólogo pelo Bud Lab (decisão 15/11).
- Notificações de produto por e-mail (card próprio).
- Segredos Resend / tokens Supabase no repositório.
