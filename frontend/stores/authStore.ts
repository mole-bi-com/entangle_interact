import { create } from 'zustand';
import * as authApi from '@/lib/api/authApi';
import { useToastStore } from '@/stores/toastStore';
import { setAuthTokens, getAuthTokens, clearAuthTokens, getAuthCookie, setAuthCookie } from '@/lib/cookieUtils';

interface User {
  userId: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  role: 'patient' | 'doctor' | 'admin';
  patientNumber?: string; // 환자인 경우 환자번호
  birthDate?: string; // 환자인 경우 생년월일
  assignedDoctorId?: string; // 환자인 경우 담당 의사
  assignedPatients?: string[]; // 의사인 경우 담당 환자 목록
  licenseNumber?: string; // 의사인 경우 의사 면허 번호
  hospital?: string; // 의사인 경우 소속 병원
  avatarConfig?: { // 의사인 경우 아바타 설정
    avatarId: string;
    avatarName: string;
    voiceId: string;
    voiceEmotion: string;
    specialty: string;
  };
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  accessToken: string | null;
  idToken: string | null;
  refreshToken: string | null;

  // Actions
  login: (email: string, password: string) => Promise<void>;
  patientLogin: (patientNumber: string, birthdate: string) => Promise<void>;
  signup: (userData: SignupData) => Promise<void>;
  logout: () => void;
  setUser: (user: User) => void;
  setTokens: (accessToken: string, idToken: string, refreshToken: string) => void;
  refreshAccessToken: () => Promise<boolean>;
  checkAuth: () => Promise<void>;
}

interface SignupData {
  email: string;
  password: string;
  fullName: string;
  phoneNumber: string;
  role?: 'patient' | 'doctor';
  // Doctor specific fields
  licenseNumber?: string;
  hospital?: string;
  specialty?: string;
  // Patient specific fields
  birthDate?: string;
  gender?: 'male' | 'female' | 'other';
}

const useAuthStore = create<AuthState>()((set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      accessToken: null,
      idToken: null,
      refreshToken: null,

      login: async (email: string, password: string) => {
        set({ isLoading: true });
        try {
          // IMPORTANT: Clear existing tokens first to prevent token conflicts
          clearAuthTokens();

          // Use real AWS Cognito API
          const response = await authApi.login({ email, password });

          const user: User = {
            userId: response.user.userId,
            email: response.user.email,
            fullName: response.user.fullName,
            role: response.user.role,
            assignedDoctorId: response.user.assignedDoctorId,
          };

          // Save NEW tokens to cookies with proper domain/security attributes
          setAuthTokens(response.accessToken, response.idToken, response.refreshToken);

          set({
            user,
            isAuthenticated: true,
            accessToken: response.accessToken,
            idToken: response.idToken,
            refreshToken: response.refreshToken,
            isLoading: false
          });

        } catch (error) {
          console.error('[authStore] Login failed:', error);
          set({ isLoading: false });
          throw error;
        }
      },

      patientLogin: async (patientNumber: string, birthdate: string) => {
        set({ isLoading: true });
        try {
          // IMPORTANT: Clear existing tokens first to prevent token conflicts
          // This ensures old doctor/admin tokens don't interfere with patient login
          clearAuthTokens();

          // Use real patient login API
          const response = await authApi.patientLogin({ patientNumber, birthdate });

          console.log('[authStore] Patient login response tokens:', {
            hasAccessToken: !!response.accessToken,
            hasIdToken: !!response.idToken,
            hasRefreshToken: !!response.refreshToken,
            userId: response.user.userId
          });

          const user: User = {
            userId: response.user.userId,
            email: response.user.email || '',
            fullName: response.user.fullName,
            phoneNumber: response.user.phoneNumber,
            role: 'patient',
            patientNumber: response.user.patientNumber || patientNumber, // Fallback to login input
            birthDate: response.user.birthDate || birthdate,
            assignedDoctorId: response.user.assignedDoctorId,
          };

          // Save NEW patient tokens to cookies with proper domain/security attributes
          setAuthTokens(response.accessToken, response.idToken, response.refreshToken);

          set({
            user,
            isAuthenticated: true,
            accessToken: response.accessToken,
            idToken: response.idToken,
            refreshToken: response.refreshToken,
            isLoading: false
          });


        } catch (error) {
          console.error('[authStore] Patient login failed:', error);
          set({ isLoading: false });
          throw error;
        }
      },

      signup: async (userData: SignupData) => {
        set({ isLoading: true });
        try {
          // Register with real AWS Cognito API
          await authApi.register({
            email: userData.email,
            password: userData.password,
            fullName: userData.fullName,
            phoneNumber: userData.phoneNumber,
            role: userData.role || 'patient',
            licenseNumber: userData.licenseNumber,
            hospital: userData.hospital,
            specialty: userData.specialty,
          });

          // Auto login after signup
          await get().login(userData.email, userData.password);

        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      logout: () => {
        // 쿠키에서 토큰 제거 (proper domain/path attributes)
        clearAuthTokens();

        // 상태 초기화
        set({
          user: null,
          isAuthenticated: false,
          accessToken: null,
          idToken: null,
          refreshToken: null
        });
      },

      setUser: (user: User) => {
        set({ user, isAuthenticated: true });
      },

      setTokens: (accessToken: string, idToken: string, refreshToken: string) => {
        setAuthTokens(accessToken, idToken, refreshToken);
        set({ accessToken, idToken, refreshToken });
      },

      refreshAccessToken: async () => {
        const refreshToken = getAuthCookie('refreshToken');

        if (!refreshToken) {
          // refreshToken이 없으면 로그아웃
          get().logout();
          return false;
        }

        try {
          // refreshToken API 호출
          const tokens = await authApi.refreshToken(refreshToken);

          // 새 토큰 저장 (with proper domain/security attributes)
          setAuthCookie('accessToken', tokens.accessToken, 7);
          setAuthCookie('idToken', tokens.idToken, 7);

          set({
            accessToken: tokens.accessToken,
            idToken: tokens.idToken
          });

          return true;
        } catch (error) {
          console.error('Token refresh failed:', error);
          // 사용자에게 알림
          useToastStore.getState().addToast('로그인 세션이 만료되었습니다. 다시 로그인해주세요.', 'error');
          // 갱신 실패 시 로그아웃
          get().logout();
          return false;
        }
      },

      checkAuth: async () => {
        const currentState = get();

        // **간단한 로직: 이미 user가 있으면 아무것도 하지 않음**
        // login() 함수가 이미 user와 isAuthenticated를 설정했으므로
        // checkAuth는 그 상태를 변경하지 말아야 함
        if (currentState.user && currentState.isAuthenticated) {
          return;
        }

        // 쿠키 체크 (with proper domain/path attributes)
        const tokens = getAuthTokens();
        const { accessToken, idToken, refreshToken } = tokens;

        // 토큰이 전혀 없으면 로그아웃 상태
        if (!accessToken && !idToken && !refreshToken) {
          set({ isAuthenticated: false, user: null });
          return;
        }

        // 토큰은 있지만 user가 없는 경우 (페이지 새로고침 등)
        // 백엔드에서 사용자 프로필을 가져와 복원
        if (idToken) {
          try {
            const userProfile = await authApi.getUserProfile(idToken);

            set({
              user: userProfile,
              isAuthenticated: true,
              accessToken,
              idToken,
              refreshToken
            });
          } catch (error: any) {
            console.error('[authStore] Failed to fetch user profile:', error);

            // 401 에러만 로그아웃 처리 (인증 실패)
            // 네트워크 에러나 서버 에러(500 등)는 쿠키 유지
            const errorMessage = error?.message || '';
            const is401Error = errorMessage.includes('401') || errorMessage.includes('Unauthorized');

            if (is401Error) {
              get().logout();
            } else {
              // 쿠키는 유지하되, store는 비인증 상태로 둠
              // 다음 checkAuth 호출 시 재시도됨
              set({ isAuthenticated: false, user: null });
            }
          }
        } else {
          set({ isAuthenticated: false, user: null });
        }
      }
}));

export default useAuthStore;