-- Auth shell precisa ler o próprio `membro` ativo (Entrada e sessão · aceite #6).
-- RLS `membro_colegas_le` já restringe às instituições do usuário.

grant select on casadobud.membro to authenticated;
