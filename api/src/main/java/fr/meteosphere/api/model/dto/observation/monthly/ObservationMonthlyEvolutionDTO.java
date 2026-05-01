
package fr.meteosphere.api.model.dto.observation.monthly;


import java.math.BigDecimal;

public interface ObservationMonthlyEvolutionDTO {
   
    Integer getAnnee();
    Integer getMois();
    String getMoisNom();
    BigDecimal getTemperaturemaxmoyenne();
    BigDecimal getTemperatureminmoyenne();
    BigDecimal getTemperaturemoyenne();
    BigDecimal getPrecipitationmoyenne();
    BigDecimal getVentmaxmoyen();
    BigDecimal getHumiditemoyenne();
    BigDecimal getEnsoleillementmoyen();
    Integer getNbmois();

}