package fr.meteosphere.api.service;

import fr.meteosphere.api.exception.ResourceNotFoundException;
import fr.meteosphere.api.mapper.FavoriteMapper;
import fr.meteosphere.api.model.dto.favorite.FavoriteResponse;
import fr.meteosphere.api.model.entity.Favorite;
import fr.meteosphere.api.model.entity.Station;
import fr.meteosphere.api.model.entity.User;
import fr.meteosphere.api.repository.FavoriteRepository;
import fr.meteosphere.api.repository.StationRepository;
import fr.meteosphere.api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class FavoriteService {

    private final FavoriteRepository favoriteRepository;
    private final StationRepository stationRepository;
    private final UserRepository userRepository;
    private final FavoriteMapper favoriteMapper;

    @Transactional
    public FavoriteResponse addFavorite(Integer userId, Integer stationId) {
        if (favoriteRepository.existsByUserIdAndStationId(userId, stationId)) {
            throw new RuntimeException("Cette station est déjà dans vos favoris");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));
        Station station = stationRepository.findById(stationId)
                .orElseThrow(() -> new ResourceNotFoundException("Station non trouvée"));

        Favorite favorite = Favorite.builder()
                .id(new Favorite.FavoriteId(user.getId(), station.getId()))
                .user(user)
                .station(station)
                .build();

        Favorite savedFavorite = favoriteRepository.save(favorite);
        return favoriteMapper.toDTO(savedFavorite);
    }

    @Transactional(readOnly = true)
    public List<FavoriteResponse> getUserFavorites(Integer userId) {
        return favoriteRepository.findByUserId(userId).stream()
                .map(favoriteMapper::toDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public void removeFavorite(Integer userId, Integer stationId) {
        if (!favoriteRepository.existsByUserIdAndStationId(userId, stationId)) {
            throw new ResourceNotFoundException("Favori non trouvé");
        }
        favoriteRepository.deleteByUserIdAndStationId(userId, stationId);
    }
}
