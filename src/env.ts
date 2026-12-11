import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PUBLIC_API_BASE: {
		public: true,
		schema: (value) => value,
		description:
			'Base URL of the mwmbl API. Left unset in production; set to point the app at a local mwmbl during development.'
	}
});
