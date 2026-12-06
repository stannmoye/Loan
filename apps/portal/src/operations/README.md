# Operations verification workspace integration

The verification workspace is deliberately disconnected in the default portal preview. Do not supply a fake token or synthetic customer cases to make it appear live.

After an administrator identity provider is selected and configured, the composition root may create the adapter using the provider's token callback:

```tsx
import App from "../App";
import { createAdminOperationsApiClient } from "./verification-api";

const adminApi = createAdminOperationsApiClient({
  baseUrl: import.meta.env.VITE_API_BASE_URL,
  getAccessToken: () => administratorIdentity.getAccessToken(),
});

root.render(<App adminApi={adminApi} />);
```

The example is a wiring contract, not an active identity integration. `administratorIdentity` is intentionally not defined in this repository. The actual provider must issue short-lived administrator access tokens with the required permissions; the API remains the authority for every permission check.

The client:
- obtains a fresh token for every request;
- requires HTTPS except loopback development;
- sends bearer authorization without browser cookies;
- disables caching and rejects redirects;
- does not persist tokens in local storage;
- surfaces server authorization failures without retrying under a broader identity.

Required permissions are `applications:review`, `verification:provider_check`, `verification:decide`, `risk_policies:write` and `risk_policies:publish`. Assign only the minimum permission set to each staff role. The author cannot review their own verification case or publish their own risk policy.
