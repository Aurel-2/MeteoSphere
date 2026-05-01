package fr.meteosphere.api.service;

import fr.meteosphere.api.exception.GlobalExceptionHandler;
import fr.meteosphere.api.exception.ResourceNotFoundException;
import fr.meteosphere.api.mapper.UserMapper;
import fr.meteosphere.api.model.dto.user.UserRequest;
import fr.meteosphere.api.model.dto.user.UserResponse;
import fr.meteosphere.api.model.entity.User;
import fr.meteosphere.api.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private UserMapper userMapper;

    @InjectMocks
    private UserService userService;

    @Test
    @DisplayName("Should create user successfully")
    void givenUserRequest_whenCreateUser_thenReturnUserResponse() {

        UserRequest request = UserRequest.builder()
                .firstName("John")
                .lastName("Doe")
                .email("john@example.com")
                .password("plainPassword")
                .role("USER")
                .build();
        User user = User.builder().password("plainPassword").build();
        User savedUser = User.builder().id(1).password("encodedPassword").build();
        UserResponse response = UserResponse.builder().id(1).build();

        when(userRepository.existsByEmail("john@example.com")).thenReturn(false);
        when(userMapper.toEntity(request)).thenReturn(user);
        when(passwordEncoder.encode("plainPassword")).thenReturn("encodedPassword");
        when(userRepository.save(user)).thenReturn(savedUser);
        when(userMapper.toDTO(savedUser)).thenReturn(response);

        UserResponse result = userService.createUser(request);

        assertThat(result).isNotNull();
        assertThat(result.getId()).isEqualTo(1);
        verify(passwordEncoder).encode("plainPassword");
        verify(userRepository).save(user);
    }

    @Test
    @DisplayName("Should throw EmailAlreadyExistsException when email already exists")
    void givenExistingEmail_whenCreateUser_thenThrowException() {
        UserRequest request = UserRequest.builder()
                .email("existing@example.com")
                .build();

        when(userRepository.existsByEmail("existing@example.com")).thenReturn(true);

        assertThatThrownBy(() -> userService.createUser(request))
                .isInstanceOf(GlobalExceptionHandler.EmailAlreadyExistsException.class)
                .hasMessageContaining("Email already exists: existing@example.com");
    }

    @Test
    @DisplayName("Should get user by id")
    void givenId_whenGetUserById_thenReturnUserResponse() {

        Integer id = 1;
        User user = User.builder().id(id).build();
        UserResponse response = UserResponse.builder().id(id).build();

        when(userRepository.findById(id)).thenReturn(Optional.of(user));
        when(userMapper.toDTO(user)).thenReturn(response);

        UserResponse result = userService.getUserById(id);

        assertThat(result).isNotNull();
        assertThat(result.getId()).isEqualTo(id);
    }

    @Test
    @DisplayName("Should throw ResourceNotFoundException when user not found by id")
    void givenInvalidId_whenGetUserById_thenThrowException() {
        when(userRepository.findById(1)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> userService.getUserById(1))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("User not found with id: 1");
    }

    @Test
    @DisplayName("Should return all users")
    void whenGetAllUsers_thenReturnList() {
        User user = new User();
        UserResponse response = new UserResponse();
        when(userRepository.findAll()).thenReturn(List.of(user));
        when(userMapper.toDTO(user)).thenReturn(response);
        List<UserResponse> results = userService.getAllUsers();
        assertThat(results).hasSize(1);
    }

    @Test
    @DisplayName("Should update user successfully")
    void givenIdAndRequest_whenUpdateUser_thenReturnUpdatedUserResponse() {
        Integer id = 1;
        UserRequest request = UserRequest.builder()
                .firstName("Updated")
                .lastName("Name")
                .email("updated@example.com")
                .password("newPassword")
                .role("ADMIN")
                .build();
        User existingUser = User.builder().id(id).build();
        User savedUser = User.builder().id(id).build();
        UserResponse response = UserResponse.builder().id(id).build();

        when(userRepository.findById(id)).thenReturn(Optional.of(existingUser));
        when(passwordEncoder.encode("newPassword")).thenReturn("encodedNewPassword");
        when(userRepository.save(any(User.class))).thenReturn(savedUser);
        when(userMapper.toDTO(savedUser)).thenReturn(response);

        UserResponse result = userService.updateUserId(id, request);

        assertThat(result).isNotNull();
        verify(userRepository).save(existingUser);
        assertThat(existingUser.getFirstName()).isEqualTo("Updated");
        assertThat(existingUser.getPassword()).isEqualTo("encodedNewPassword");
    }

    @Test
    @DisplayName("Should delete user successfully")
    void givenId_whenDeleteUser_thenCallRepositoryDelete() {
        Integer id = 1;
        when(userRepository.existsById(id)).thenReturn(true);
        userService.deleteUser(id);
        verify(userRepository).deleteById(id);
    }
}


