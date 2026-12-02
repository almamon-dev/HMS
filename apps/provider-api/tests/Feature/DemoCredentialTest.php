<?php

declare(strict_types=1);

namespace Tests\Feature;

use Database\Seeders\DemoCredentialSeeder;
use Database\Seeders\DoctorSeeder;
use Database\Seeders\PortalAccountSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class DemoCredentialTest extends TestCase
{
    use RefreshDatabase;

    public function test_demo_credentials_endpoint_returns_one_credential_per_portal_role_from_database(): void
    {
        $this->seed(PortalAccountSeeder::class);
        $this->seed(DoctorSeeder::class);
        $this->seed(DemoCredentialSeeder::class);

        $response = $this->getJson('/api/v1/auth/demo-credentials');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonCount(10, 'credentials');

        $credentials = $response->json('credentials');
        $roles = array_column($credentials, 'role');

        $this->assertSame([
            'superadmin',
            'admin',
            'doctor',
            'pharmacist',
            'pathologist',
            'radiologist',
            'accountant',
            'receptionist',
            'nurse',
            'patient',
        ], $roles);

        foreach ($credentials as $credential) {
            $loginResponse = $this->postJson('/api/v1/auth/login', [
                'email' => $credential['email'],
                'password' => $credential['password'],
            ]);

            $loginResponse->assertOk()
                ->assertJsonPath('success', true)
                ->assertJsonPath('user.role', $credential['role']);
        }
    }
}

