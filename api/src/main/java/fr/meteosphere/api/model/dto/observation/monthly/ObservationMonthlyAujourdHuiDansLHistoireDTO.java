package fr.meteosphere.api.model.dto.observation.monthly;

import java.math.BigDecimal;
import java.time.LocalDate;
public interface ObservationMonthlyAujourdHuiDansLHistoireDTO {

   String getRegion();

    BigDecimal getTempMaxMoyenne();
    BigDecimal getTempMinMoyenne();

    BigDecimal getTempRecordChaud();
    LocalDate getDateTempRecordChaud();

    BigDecimal getTempRecordFroid();
    LocalDate getDateTempRecordFroid();

    BigDecimal getPluieMoyenne();
    BigDecimal getRecordPluieJour();
    LocalDate getDateRecordPluieJour();

    BigDecimal getNeigeMoyenne();
    BigDecimal getRecordNeige();
    LocalDate getDateRecordNeige();

    BigDecimal getHumiditeMoyenne();
    BigDecimal getRecordHumidite();
    LocalDate getDateRecordHumidite();

    BigDecimal getVentMoyen();
    BigDecimal getRecordVent();
    LocalDate getDateRecordVent();
}
