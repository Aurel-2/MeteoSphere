package fr.meteosphere.api.controller;

import fr.meteosphere.api.model.dto.auth.AuthResponse;
import fr.meteosphere.api.model.dto.user.UserRequest;
import fr.meteosphere.api.model.entity.User;
import fr.meteosphere.api.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Authentification", description = "Endpoints pour l'authentification")
public class AuthController {

    private final AuthService authService;

    @Operation(summary = "Inscription")
    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody @Valid UserRequest request) {
        try {
            // Convert DTO -> Entity
            User user = User.builder()
                    .firstName(request.getFirstName())
                    .lastName(request.getLastName())
                    .email(request.getEmail())
                    .password(request.getPassword()) // sera hashé dans le service
                    .role(request.getRole() != null ? request.getRole() : "USER")
                    .build();

            String token = authService.register(user);
            return ResponseEntity.ok(new AuthResponse(token));
        } catch (RuntimeException e) {
            // renvoyer erreur claire à Angular
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("message", "Erreur serveur inattendue"));
        }
    }

    @Operation(summary = "Connexion")
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        String password = request.get("password");
        String token = authService.login(email, password);
        return ResponseEntity.ok(new AuthResponse(token));
    }
}
