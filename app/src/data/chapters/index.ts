import type { Chapter } from '../../types';
import { CHAPTER_ORDER } from '../../types';
import metropolisMentalLife from './metropolis-mental-life';
import protestantEthic from './protestant-ethic';
import marxConflictTheory from './marx-conflict-theory';
import socialModelDisability from './social-model-disability';
import divisionOfLabour from './division-of-labour';
import socialMovements from './social-movements';
import sociologicalImagination from './sociological-imagination';
import patriarchy from './patriarchy';
import stratification from './stratification';
import sociologicalResearch from './sociological-research';
import clothesWeWear from './clothes-we-wear';
import dramaturgy from './dramaturgy';
import cultureSocialization from './culture-socialization';
import devianceSocialControl from './deviance-social-control';
import productionOfSpace from './production-of-space';

const byId: Record<string, Chapter> = {
  'metropolis-mental-life': metropolisMentalLife,
  'protestant-ethic': protestantEthic,
  'marx-conflict-theory': marxConflictTheory,
  'social-model-disability': socialModelDisability,
  'division-of-labour': divisionOfLabour,
  'social-movements': socialMovements,
  'sociological-imagination': sociologicalImagination,
  patriarchy,
  stratification,
  'sociological-research': sociologicalResearch,
  'clothes-we-wear': clothesWeWear,
  dramaturgy,
  'culture-socialization': cultureSocialization,
  'deviance-social-control': devianceSocialControl,
  'production-of-space': productionOfSpace,
};

/** All available chapters in default display order. */
export const chapters: Chapter[] = CHAPTER_ORDER.filter((id) => byId[id]).map(
  (id) => byId[id],
);

export function getChapter(id: string): Chapter | undefined {
  return byId[id];
}

export function isChapterAvailable(id: string): boolean {
  return Boolean(byId[id]);
}
