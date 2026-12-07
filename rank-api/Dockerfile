FROM python:3.12-alpine
WORKDIR /app
COPY server.py .
RUN adduser -D app && mkdir /data && chown app /data
USER app
VOLUME /data
EXPOSE 8080
CMD ["python", "server.py"]
