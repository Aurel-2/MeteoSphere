package fr.meteosphere.api.service;


import fr.meteosphere.api.exception.GlobalExceptionHandler;
import fr.meteosphere.api.exception.ResourceNotFoundException;
import fr.meteosphere.api.mapper.UserMapper;
import fr.meteosphere.api.model.dto.user.UserRequest;
import fr.meteosphere.api.model.dto.user.UserResponse;
import fr.meteosphere.api.model.dto.user.UserUpdateRequest;
import fr.meteosphere.api.model.entity.User;
import fr.meteosphere.api.repository.UserRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class UserService {

    private static final Set<String> ALLOWED_ROLES = Set.of("USER", "ADMIN");

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserMapper userMapper;

    private UserResponse getUserResponse(@Valid UserRequest dto, User existing) {
        existing.setFirstName(dto.getFirstName());
        existing.setLastName(dto.getLastName());
        existing.setEmail(dto.getEmail());
        existing.setRole(dto.getRole());
        if (dto.getPassword() != null) {
            existing.setPassword(passwordEncoder.encode(dto.getPassword()));
        }
        return userMapper.toDTO(userRepository.save(existing));
    }

    public UserResponse createUser(UserRequest dto) {
        if (userRepository.existsByEmail(dto.getEmail())) {
            throw new GlobalExceptionHandler.EmailAlreadyExistsException("Email already exists: " + dto.getEmail());
        }
        User user = userMapper.toEntity(dto);

        user.setPassword(passwordEncoder.encode(user.getPassword()));

        User saved = userRepository.save(user);

        return userMapper.toDTO(saved);
    }

    public UserResponse getUserById(Integer id) {
        return userRepository.findById(id)
                .map(userMapper::toDTO)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
    }



    public UserResponse updateUserId(Integer id, @Valid UserRequest dto) {
        User existing = userRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        return getUserResponse(dto, existing);
    }

    public UserResponse updateUserEmail(String email, @Valid UserRequest dto) {
        User existing = userRepository.findByEmail(email).orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));
        return getUserResponse(dto, existing);
    }

    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .map(userMapper::toDTO)
                .toList();
    }

    public UserResponse updateUserRole(Integer id, String rawRole) {
        User existing = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));

        String normalizedRole = normalizeRole(rawRole);
        existing.setRole(normalizedRole);

        return userMapper.toDTO(userRepository.save(existing));
    }

    public void deleteUser(Integer id) {
        if (!userRepository.existsById(id)) {
            throw new ResourceNotFoundException("User not found with id: " + id);
        }
        userRepository.deleteById(id);
    }

    public UserResponse getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .map(userMapper::toDTO)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));
    }
    public UserResponse updateMe(String email, UserUpdateRequest dto) {


    User user = userRepository.findByEmail(email)
        .orElseThrow(() -> new ResourceNotFoundException("User not found"));

    user.setFirstName(dto.getFirstName());
    user.setLastName(dto.getLastName());

    User saved = userRepository.save(user);

    return userMapper.toDTO(saved);
}

    private String normalizeRole(String rawRole) {
        if (rawRole == null || rawRole.isBlank()) {
            throw new IllegalArgumentException("Role is required");
        }


        String normalized = rawRole.trim().toUpperCase();
        if (normalized.startsWith("ROLE_")) {
            normalized = normalized.substring(5);
        }

        if (!ALLOWED_ROLES.contains(normalized)) {
            throw new IllegalArgumentException("Invalid role. Allowed values: USER, ADMIN");
        }

        return normalized;
    }
}
