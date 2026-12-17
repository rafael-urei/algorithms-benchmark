<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui/button/index.js';
</script>

<div class="py-20 text-center">
	<p class="font-mono text-sm text-muted-foreground">{page.status}</p>
	<h1 class="mt-2 text-2xl font-semibold tracking-tight">{page.error?.message ?? 'Something went wrong'}</h1>
	<Button href="/" variant="outline" class="mt-6">Back to all algorithms</Button>
</div>
