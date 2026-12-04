package hu.szakdolgozat.borbely.security;

import hu.szakdolgozat.borbely.user.Role;
import org.springframework.core.MethodParameter;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

import java.util.Arrays;

/**
 * A controllerek {@link CurrentUser} paraméterét tölti ki a kérés hitelesítéséből (a JWT-ből).
 * Így a Spring Security csak itt és a {@code security} csomagban látszik, a service-ekben nem.
 */
public class CurrentUserArgumentResolver implements HandlerMethodArgumentResolver {

    @Override
    public boolean supportsParameter(MethodParameter parameter) {
        return CurrentUser.class.equals(parameter.getParameterType());
    }

    @Override
    public CurrentUser resolveArgument(MethodParameter parameter, ModelAndViewContainer mavContainer,
                                       NativeWebRequest webRequest, WebDataBinderFactory binderFactory) {
        if (!(webRequest.getUserPrincipal() instanceof Authentication authentication)) {
            return CurrentUser.ANONYMOUS;
        }
        Role role = Arrays.stream(Role.values())
                .filter(candidate -> Authentications.hasRole(authentication, candidate))
                .findFirst()
                .orElse(null);
        return new CurrentUser(Authentications.userId(authentication), role);
    }
}
