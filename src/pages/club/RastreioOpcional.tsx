import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/button';

import { rastreioOpcionalStyles as styles } from './RastreioOpcional.styles';

/** Arquivado 03/12 (#10): rastreios e pesquisa por gatilho saíram do produto. */
export function RastreioOpcional() {
  const navigate = useNavigate();

  return (
    <div className={styles.root}>
      <div>
        <h1 className={styles.title}>Pesquisa indisponível</h1>
        <p className={styles.subtitle}>
          Esta pesquisa saiu do produto. Use a pesquisa SMHAT2 coletiva no Elenco.
        </p>
      </div>
      <div className={styles.actions}>
        <Button type="button" variant="ghost" onClick={() => navigate(-1)}>
          Voltar
        </Button>
      </div>
    </div>
  );
}
