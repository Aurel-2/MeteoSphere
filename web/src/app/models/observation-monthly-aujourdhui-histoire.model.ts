export interface ObservationMonthlyAujourdHuiDansLHistoireDTO {
  region: string;

  tempMaxMoyenne: number;
  tempMinMoyenne: number;

  tempRecordChaud: number;
  dateTempRecordChaud: string;

  tempRecordFroid: number;
  dateTempRecordFroid: string;

  pluieMoyenne: number;
  recordPluieJour: number;
  dateRecordPluieJour: string;

  neigeMoyenne: number;
  recordNeige: number;
  dateRecordNeige: string;

  humiditeMoyenne: number;
  recordHumidite: number;
  dateRecordHumidite: string;

  ventMoyen: number;
  recordVent: number;
  dateRecordVent: string;
}
