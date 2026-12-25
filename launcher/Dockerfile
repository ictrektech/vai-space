FROM scratch
COPY serve /serve
USER 65532:65532
HEALTHCHECK --interval=20s --timeout=4s --start-period=3s CMD ["/serve","check"]
ENTRYPOINT ["/serve"]
