package com.udea.icarus.shared;

import io.opentelemetry.api.OpenTelemetry;
import io.opentelemetry.instrumentation.logback.appender.v1_0.OpenTelemetryAppender;
import org.springframework.beans.factory.InitializingBean;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.Configuration;

/**
 * Conecta el appender OTEL de logback-spring.xml con el OpenTelemetry que arma Spring Boot, para que los logs
 * salgan por OTLP (Loki) con el traceId/spanId de la peticion. El destino y los headers son los mismos de
 * metricas y trazas (OTEL_EXPORTER_OTLP_ENDPOINT / OTEL_EXPORTER_OTLP_HEADERS).
 */
@Configuration(proxyBeanMethods = false)
class LogsOtelConfig implements InitializingBean {

    private final ObjectProvider<OpenTelemetry> openTelemetry;

    LogsOtelConfig(ObjectProvider<OpenTelemetry> openTelemetry) {
        this.openTelemetry = openTelemetry;
    }

    @Override
    public void afterPropertiesSet() {
        openTelemetry.ifAvailable(OpenTelemetryAppender::install);
    }
}
