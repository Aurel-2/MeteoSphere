package fr.meteosphere.api.controller;

import fr.meteosphere.api.model.dto.favorite.FavoriteResponse;
import fr.meteosphere.api.model.entity.User;
import fr.meteosphere.api.repository.UserRepository;
import fr.meteosphere.api.service.FavoriteService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/favorites")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Favorites", description = "Gestion des stations favorites")
public class FavoriteController {

    private final FavoriteService favoriteService;
    private final UserRepository userRepository;

    @Operation(summary = "Ajouter une station aux favoris")
    @PostMapping("/{stationId}")
    public ResponseEntity<FavoriteResponse> addFavorite(@PathVariable Integer stationId) {
        Integer userId = getCurrentUserId();
        return ResponseEntity.ok(favoriteService.addFavorite(userId, stationId));
    }

    @Operation(summary = "Récupérer les favoris de l'utilisateur connecté")
    @GetMapping
    public ResponseEntity<List<FavoriteResponse>> getUserFavorites() {
        Integer userId = getCurrentUserId();
        return ResponseEntity.ok(favoriteService.getUserFavorites(userId));
    }

    @Operation(summary = "Supprimer une station des favoris")
    @DeleteMapping("/{stationId}")
    public ResponseEntity<Void> removeFavorite(@PathVariable Integer stationId) {
        Integer userId = getCurrentUserId();
        favoriteService.removeFavorite(userId, stationId);
        return ResponseEntity.noContent().build();
    }

    /**
     * Simule la récupération de l'ID de l'utilisateur authentifié.
     */
    private Integer getCurrentUserId() {
        String email = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        User user = userRepository.findByEmail(email).orElseThrow(() -> new RuntimeException("Utilisateur non authentifié"));
        return user.getId();
    }
}
