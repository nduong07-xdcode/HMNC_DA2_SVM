let manager;
let loginConfig;
let account;

document.querySelector("#retryLogin").onclick = () => location.replace(location.pathname);

async function signIn() {
  const response = await fetch(API_BASE_URL + "/auth/config");
  if (!response.ok) throw new Error("Backend DA2 chưa sẵn sàng cho đăng nhập.");
  loginConfig = await response.json();
  manager = new oidc.UserManager({
    authority: loginConfig.issuer,
    client_id: loginConfig.clientId,
    redirect_uri: location.origin + "/",
    response_type: "code",
    scope: "openid email profile",
    automaticSilentRenew: true,
    monitorSession: false
  });
  const params = new URLSearchParams(location.search);
  let user;
  if (params.has("state") && (params.has("code") || params.has("error"))) {
    try {
      user = await manager.signinRedirectCallback();
    } finally {
      history.replaceState({}, "", location.pathname);
    }
  } else {
    user = await manager.getUser();
  }
  if (!user || user.expired) {
    await manager.signinRedirect();
    return false;
  }
  account = user.profile;
  document.querySelector("#logout").onclick = async () => {
    await manager.removeUser();
    location.replace(loginConfig.portal + "/login?mode=logout");
  };
  return true;
}

async function accessToken() {
  const user = await manager.getUser();
  if (!user || user.expired || user.profile.sub !== account.sub) {
    await manager.signinRedirect();
    throw new Error("Đang chuyển đến cổng đăng nhập.");
  }
  return user.access_token;
}

async function apiFetch(path, options = {}) {
  const token = await accessToken();
  const headers = new Headers(options.headers);
  headers.set("Authorization", "Bearer " + token);
  const response = await fetch(API_BASE_URL + path, { ...options, headers });
  if (response.status === 401) {
    await manager.removeUser();
    document.querySelector(".app-container").hidden = true;
    document.querySelector("#authPanel").hidden = false;
    document.querySelector("#retryLogin").hidden = false;
    document.querySelector("#authMessage").textContent = "Phiên DA2 không hợp lệ. Hãy đăng nhập lại.";
    throw new Error("Phiên DA2 không hợp lệ. Hãy đăng nhập lại.");
  }
  return response;
}
