package fr.meteosphere.api.service;

import fr.meteosphere.api.exception.ResourceNotFoundException;
import fr.meteosphere.api.mapper.StationMapper;
import fr.meteosphere.api.model.dto.station.StationResponse;
import fr.meteosphere.api.model.entity.Station;
import fr.meteosphere.api.repository.StationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Date;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StationService {
    private final StationRepository stationRepository;
    private final StationMapper stationMapper;

    public List<StationResponse> getAllStations() {
        return stationRepository.findAll().stream()
                .map(stationMapper::toDTO)
                .collect(Collectors.toList());
    }

    public StationResponse getStationById(Integer id) {
        Station station = stationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Station not found with id: " + id));
        return stationMapper.toDTO(station);
    }

    public StationResponse getStationByCode(String stationCode) {
        Station station = stationRepository.findByStationCode(stationCode)
                .orElseThrow(() -> new ResourceNotFoundException("Station not found with code: " + stationCode));
        return stationMapper.toDTO(station);
    }

    public List<StationResponse> searchStationsByName(String name) {
        return stationRepository.findByNameContainingIgnoreCase(name).stream()
                .map(stationMapper::toDTO)
                .collect(Collectors.toList());
    }

    public List<StationResponse> getStationsByDepartment(String deptCode) {
        return stationRepository.findByDepartment_DeptCode(deptCode).stream()
                .map(stationMapper::toDTO)
                .collect(Collectors.toList());
    }

    public List<StationResponse> getStationsByDateInterval(Date startDate, Date endDate) {
        return stationRepository.findStationsByDateInterval(startDate, endDate).stream()
                .map(stationMapper::toDTO)
                .collect(Collectors.toList());
    }
}