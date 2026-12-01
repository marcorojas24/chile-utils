# Security policy

## Supported versions

Security fixes are released for the latest minor version of each package.

## Reporting a vulnerability

Please report privately through
[GitHub Security Advisories](https://github.com/marcorojas24/chile-utils/security/advisories/new)
rather than opening a public issue. Include the affected package and version and a way to
reproduce the problem.

You can expect an acknowledgement within 5 business days. Once a fix is ready it is
released and the advisory is published, crediting the reporter unless they prefer otherwise.

## Scope notes

- The packages never send data anywhere except `@planofocal/nestjs-chile`'s indicator
  providers, which only call the API you configure (mindicador.cl or the CMF API).
- The CMF API key is sent as a query parameter, as the CMF API requires; the library keeps
  it out of error messages. Treat request logs of your HTTP client accordingly.
