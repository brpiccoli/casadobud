import {
  buildFirstAccessSubtitle,
  isEmailAllowed,
  isOpsAlwaysAllowedEmail,
  parseEmailList,
} from './auth.utils';

describe('parseEmailList', () => {
  it('returns an empty list when the value is missing or blank', () => {
    expect(parseEmailList(undefined)).toEqual([]);
    expect(parseEmailList('  ,  ')).toEqual([]);
  });

  it('normalizes case and whitespace', () => {
    expect(parseEmailList(' Suporte@FaleComBud.com.br , outra@clube.com ')).toEqual([
      'suporte@falecombud.com.br',
      'outra@clube.com',
    ]);
  });
});

describe('isOpsAlwaysAllowedEmail', () => {
  it('always allows the Bud ops mailbox', () => {
    expect(isOpsAlwaysAllowedEmail('SUPORTE@falecombud.com.br')).toBe(true);
  });

  it('rejects other emails', () => {
    expect(isOpsAlwaysAllowedEmail('atleta@gmail.com')).toBe(false);
    expect(isOpsAlwaysAllowedEmail(undefined)).toBe(false);
  });
});

describe('isEmailAllowed', () => {
  const allowed = ['outro@clube.com'];

  it('allows everyone when the list is empty', () => {
    expect(isEmailAllowed('atleta@gmail.com', [])).toBe(true);
  });

  it('allows listed emails regardless of case', () => {
    expect(isEmailAllowed('OUTRO@clube.com', allowed)).toBe(true);
  });

  it('always allows ops email even when not listed', () => {
    expect(isEmailAllowed('suporte@falecombud.com.br', allowed)).toBe(true);
  });

  it('blocks unlisted or missing emails', () => {
    expect(isEmailAllowed('atleta@gmail.com', allowed)).toBe(false);
    expect(isEmailAllowed(undefined, allowed)).toBe(false);
  });
});

describe('buildFirstAccessSubtitle', () => {
  it('inclui a instituição quando houver', () => {
    expect(buildFirstAccessSubtitle('Aurora Logística')).toContain('para a Aurora Logística');
    expect(buildFirstAccessSubtitle('Aurora Logística')).toContain('O link vale por 7 dias');
  });

  it('omite a instituição quando ausente', () => {
    expect(buildFirstAccessSubtitle(null)).not.toContain('para a');
  });
});
