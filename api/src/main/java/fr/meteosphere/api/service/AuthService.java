package fr.meteosphere.api.service;

import fr.meteosphere.api.model.entity.Token;
import fr.meteosphere.api.model.entity.User;
import fr.meteosphere.api.repository.TokenRepository;
import fr.meteosphere.api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final TokenRepository tokenRepository;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;

    @Transactional
public String register(User user) {

    if (userRepository.existsByEmail(user.getEmail())) {
        throw new RuntimeException("Un utilisateur avec cet email existe déjà");
    }

    user.setPassword(passwordEncoder.encode(user.getPassword()));
    user.setRole("USER");

    User savedUser = userRepository.save(user);

    String jwtToken = jwtService.generateToken(savedUser.getEmail());

    saveUserToken(savedUser, jwtToken);

    return jwtToken;
}


    @Transactional
    public String login(String email, String password) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));

        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new RuntimeException("Identifiants invalides");
        }

        String jwtToken = jwtService.generateToken(user.getEmail());
        revokeAllUserTokens(user);
        saveUserToken(user, jwtToken);
        return jwtToken;
    }

    private void saveUserToken(User user, String jwtToken) {
        var token = Token.builder()
                .user(user)
                .token(jwtToken)
                .revoked(false)
                .build();
        tokenRepository.save(token);
    }

    private void revokeAllUserTokens(User user) {
        var validTokens = tokenRepository.findAllValidTokensByUser(user.getId());
        if (validTokens.isEmpty()) return;
        validTokens.forEach(t -> t.setRevoked(true));
        tokenRepository.saveAll(validTokens);
    }
}