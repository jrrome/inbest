package gal.usc.etse.inbest.model.dto;

import jakarta.validation.constraints.NotBlank;
import tools.jackson.databind.JsonNode;

// Una operación de JSON Patch (RFC 6902)
public record PatchOperation(@NotBlank String op, @NotBlank String path, JsonNode value) {
}
