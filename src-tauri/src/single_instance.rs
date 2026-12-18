#[cfg(windows)]
mod imp {
    use std::ffi::c_void;
    use tauri::AppHandle;

    const ERROR_ALREADY_EXISTS: u32 = 183;
    const EVENT_MODIFY_STATE: u32 = 0x0002;
    const INFINITE: u32 = 0xFFFF_FFFF;

    #[link(name = "kernel32")]
    unsafe extern "system" {
        fn CreateMutexW(
            attrs: *const c_void,
            initial_owner: i32,
            name: *const u16,
        ) -> *mut c_void;
        fn CreateEventW(
            attrs: *const c_void,
            manual_reset: i32,
            initial_state: i32,
            name: *const u16,
        ) -> *mut c_void;
        fn OpenEventW(desired_access: u32, inherit_handle: i32, name: *const u16) -> *mut c_void;
        fn SetEvent(handle: *mut c_void) -> i32;
        fn WaitForSingleObject(handle: *mut c_void, millis: u32) -> u32;
        fn GetLastError() -> u32;
        fn CloseHandle(handle: *mut c_void) -> i32;
    }

    pub struct SingleInstanceGuard {
        mutex: *mut c_void,
        event: *mut c_void,
    }

    // Win32 synchronization handles are process-wide and safe to own across threads.
    unsafe impl Send for SingleInstanceGuard {}
    unsafe impl Sync for SingleInstanceGuard {}

    impl Drop for SingleInstanceGuard {
        fn drop(&mut self) {
            unsafe {
                if !self.event.is_null() {
                    CloseHandle(self.event);
                }
                if !self.mutex.is_null() {
                    CloseHandle(self.mutex);
                }
            }
        }
    }

    fn wide_z(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }

    pub fn acquire_or_activate() -> Option<SingleInstanceGuard> {
        let mutex_name = wide_z("Local\\com.stickly.notes.instance");
        let event_name = wide_z("Local\\com.stickly.notes.activate");

        let mutex = unsafe { CreateMutexW(std::ptr::null(), 0, mutex_name.as_ptr()) };
        if mutex.is_null() {
            return Some(SingleInstanceGuard {
                mutex: std::ptr::null_mut(),
                event: std::ptr::null_mut(),
            });
        }
        let err = unsafe { GetLastError() };
        if err == ERROR_ALREADY_EXISTS {
            unsafe {
                let evt = OpenEventW(EVENT_MODIFY_STATE, 0, event_name.as_ptr());
                if !evt.is_null() {
                    SetEvent(evt);
                    CloseHandle(evt);
                }
                CloseHandle(mutex);
            }
            return None;
        }

        let event = unsafe { CreateEventW(std::ptr::null(), 0, 0, event_name.as_ptr()) };
        Some(SingleInstanceGuard { mutex, event })
    }

    pub fn spawn_activation_listener(guard: SingleInstanceGuard, app: AppHandle) {
        std::thread::spawn(move || {
            let event = guard.event;
            if event.is_null() {
                std::mem::forget(guard);
                return;
            }
            loop {
                let waited = unsafe { WaitForSingleObject(event, INFINITE) };
                if waited != 0 {
                    break;
                }
                let handle = app.clone();
                let _ = app.run_on_main_thread(move || {
                    let _ = crate::windows::show_library(&handle);
                });
            }
            drop(guard);
        });
    }
}

#[cfg(not(windows))]
mod imp {
    use tauri::AppHandle;

    pub struct SingleInstanceGuard;

    pub fn acquire_or_activate() -> Option<SingleInstanceGuard> {
        Some(SingleInstanceGuard)
    }

    pub fn spawn_activation_listener(_guard: SingleInstanceGuard, _app: AppHandle) {}
}

pub use imp::{acquire_or_activate, spawn_activation_listener};
