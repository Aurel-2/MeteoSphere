package fr.meteosphere.api.model.dto.observation.monthly;

public class IndicatorSummaryDTO {
    private String indicateur;
    private Double max;
    private Double moyenne;
    private Double min;

    public IndicatorSummaryDTO() {}

    public IndicatorSummaryDTO(String indicateur, Double max, Double moyenne, Double min) {
        this.indicateur = indicateur;
        this.max = max;
        this.moyenne = moyenne;
        this.min = min;
    }

    public String getIndicateur() {
        return indicateur;
    }
    public void setIndicateur(String indicateur) {
        this.indicateur = indicateur;
    }
    public Double getMax() {
        return max;
    }
    public void setMax(Double max) {
        this.max = max;
    }
    public Double getMoyenne() {
        return moyenne;
    }
    public void setMoyenne(Double moyenne) {
        this.moyenne = moyenne;
    }
    public Double getMin() {
        return min;
    }
    public void setMin(Double min) {
        this.min = min;
    }
}
