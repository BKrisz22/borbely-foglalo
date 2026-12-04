package hu.szakdolgozat.borbely.serviceoffering;

import hu.szakdolgozat.borbely.common.ConflictException;
import hu.szakdolgozat.borbely.common.HungarianOrder;
import hu.szakdolgozat.borbely.common.NotFoundException;
import hu.szakdolgozat.borbely.serviceoffering.dto.ServiceOfferingRequest;
import hu.szakdolgozat.borbely.serviceoffering.dto.ServiceOfferingResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

/**
 * A szolgáltatások üzleti logikája: létrehozás, módosítás és kikapcsolás,
 * a név egyediségének ellenőrzésével.
 */
@Service
public class ServiceOfferingService {

    private final ServiceOfferingRepository repository;

    public ServiceOfferingService(ServiceOfferingRepository repository) {
        this.repository = repository;
    }

    /** A szolgáltatások név szerint, a magyar ábécé szerint rendezve. */
    @Transactional(readOnly = true)
    public List<ServiceOfferingResponse> list(boolean includeInactive) {
        List<ServiceOffering> services = includeInactive ? repository.findAll() : repository.findAllByActiveTrue();
        return services.stream()
                .sorted(HungarianOrder.by(ServiceOffering::getName))
                .map(ServiceOfferingResponse::from)
                .toList();
    }

    /** A megadott azonosítójú szolgáltatások (a nem létezők kimaradnak). */
    public List<ServiceOffering> findAllById(Set<Long> ids) {
        return repository.findAllById(ids);
    }

    @Transactional(readOnly = true)
    public ServiceOfferingResponse get(Long id) {
        return ServiceOfferingResponse.from(find(id));
    }

    @Transactional
    public ServiceOfferingResponse create(ServiceOfferingRequest request) {
        String name = request.name().trim();
        if (repository.existsByNameIgnoreCase(name)) {
            throw duplicateName(name);
        }
        ServiceOffering service = new ServiceOffering(name, request.nameEn().trim(),
                blankToNull(request.description()), blankToNull(request.descriptionEn()),
                request.durationMinutes(), request.priceHuf());
        if (Boolean.FALSE.equals(request.active())) {
            service.deactivate();
        }
        return ServiceOfferingResponse.from(repository.save(service));
    }

    @Transactional
    public ServiceOfferingResponse update(Long id, ServiceOfferingRequest request) {
        ServiceOffering service = find(id);
        String name = request.name().trim();
        if (repository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw duplicateName(name);
        }
        service.update(name, request.nameEn().trim(),
                blankToNull(request.description()), blankToNull(request.descriptionEn()),
                request.durationMinutes(), request.priceHuf());
        if (Boolean.TRUE.equals(request.active())) {
            service.activate();
        } else if (Boolean.FALSE.equals(request.active())) {
            service.deactivate();
        }
        return ServiceOfferingResponse.from(service);
    }

    @Transactional
    public void deactivate(Long id) {
        find(id).deactivate();
    }

    private ServiceOffering find(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new NotFoundException("service.notFound", id));
    }

    private static ConflictException duplicateName(String name) {
        return new ConflictException("service.nameTaken", name);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
