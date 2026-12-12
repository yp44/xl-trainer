import { Fn, List, P, Step } from '@sdk/content';

export default function Projet() {
  return (
    <Step title="Le suivi commercial">
      <P>
        Le fichier des ventes du trimestre vient d’un export : les noms sont mal saisis, une région n’existe
        pas dans le barème des taux. Tu vas construire tout le suivi :
      </P>
      <List
        ordered
        items={[
          <>
            nettoyer les noms avec <Fn name="TRIM" /> et <Fn name="PROPER" /> ;
          </>,
          <>
            chercher le taux de chaque région avec <Fn name="XLOOKUP" />, sans erreur si la région manque ;
          </>,
          <>
            calculer les commissions avec <Fn name="IF" /> ;
          </>,
          <>
            faire les totaux par région avec <Fn name="UNIQUE" /> et <Fn name="SUMIFS" /> ;
          </>,
          <>
            sortir la liste des vendeurs primés avec <Fn name="FILTER" />, puis mettre en forme.
          </>,
        ]}
      />
    </Step>
  );
}
