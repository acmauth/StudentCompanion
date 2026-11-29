import { goto } from "$app/navigation";
import { getAuthClient, type Tenant } from "$services/authentication/OIDCClient";
import hooks from '$services/authentication/loginHooks/hooks';


let error = '';
let userInfo: any = null;
let isAuthenticated = false;

export async function handleCallback(url: string) {
    error = '';
    
    try {
      // Tenant was persisted by login() before the redirect
      const authClient = getAuthClient();
      if (!authClient) throw new Error('No tenant found for login callback');

      const tokens = await authClient.handleCallback(url);
      // console.log('Login successful', tokens);

      // Get user info
      // TODO multitenant: faculty userInfoUrl currently points to /students/me/grades, will likely fail for teacher tokens
      userInfo = await authClient.getUserInfo();
      isAuthenticated = true;

      
      // Login success!
      //Hooks
      // TODO multitenant: hooks may fetch student-only data, check behaviour for faculty
      await hooks();

      //Redirect with clear url
      goto('/pages/homepage', { replaceState: true });
    } catch (err) {
      console.error('Login failed:', err);
      error = err.message || 'Authentication failed';
      isAuthenticated = false;
      // Let the login page react (e.g. show the retry button)
      throw err;
    }
  }

export async function handleLogin(tenant: Tenant) {
    error = '';
    
    try {
      await getAuthClient(tenant)!.login();
    } catch (err) {
      console.error('Login initiation failed:', err);
      error = err.message || 'Failed to initiate login';
    }
  }

export async function handleLogout() {
    error = '';
    
    try {
      await getAuthClient()?.logout();
      userInfo = null;
      isAuthenticated = false;
      console.log("[src/routes/login/login.ts] Navigating to login");
      goto('/login', { replaceState: true });
    } catch (err) {
      console.error('Logout failed:', err);
      error = err.message || 'Logout failed';
    }
  }

export async function testApiCall() {
    error = '';
    
    try {
      // Example API call - replace with your actual endpoint
      const authClient = getAuthClient();
      if (!authClient) throw new Error('Not authenticated');
      const response = await authClient.fetch('https://api.example.com/test');
      const data = await response.json();
      console.log('API Response:', data);
      alert('API call successful! Check console for response.');
    } catch (err) {
      console.error('API call failed:', err);
      error = err.message || 'API call failed';
    }
}


