--
-- PostgreSQL database dump
--

\restrict gnelVUM5wkdRQEYHM3aJMUeXUlvZvkXLhvCJnGiEOLJW5CS22240FB0Z62dttZ9

-- Dumped from database version 16.13 (Ubuntu 16.13-0ubuntu0.24.04.1)
-- Dumped by pg_dump version 16.13 (Ubuntu 16.13-0ubuntu0.24.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: accessories; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.accessories (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    name_ar character varying(100),
    category character varying(50) DEFAULT 'general'::character varying,
    description text,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    stock_quantity integer DEFAULT 0,
    min_stock_level integer DEFAULT 5,
    unit_price numeric(10,2) DEFAULT 0,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.accessories OWNER TO postgres;

--
-- Name: accessories_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.accessories_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.accessories_id_seq OWNER TO postgres;

--
-- Name: accessories_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.accessories_id_seq OWNED BY public.accessories.id;


--
-- Name: accessory_assignments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.accessory_assignments (
    id integer NOT NULL,
    accessory_id integer,
    employee_id integer,
    quantity integer DEFAULT 1,
    serial_number character varying(100),
    condition character varying(50) DEFAULT 'new'::character varying,
    assigned_by character varying(255),
    assigned_date date DEFAULT CURRENT_DATE,
    notes text,
    is_returned boolean DEFAULT false,
    returned_date date,
    returned_condition character varying(50),
    return_notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.accessory_assignments OWNER TO postgres;

--
-- Name: accessory_assignments_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.accessory_assignments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.accessory_assignments_id_seq OWNER TO postgres;

--
-- Name: accessory_assignments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.accessory_assignments_id_seq OWNED BY public.accessory_assignments.id;


--
-- Name: accessory_stock_movements; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.accessory_stock_movements (
    id integer NOT NULL,
    accessory_id integer,
    movement_type character varying(20) NOT NULL,
    quantity integer NOT NULL,
    reference_type character varying(50),
    reference_id integer,
    notes text,
    created_by character varying(255),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT movement_type_check CHECK (((movement_type)::text = ANY (ARRAY[('in'::character varying)::text, ('out'::character varying)::text, ('adjustment'::character varying)::text, ('return'::character varying)::text])))
);


ALTER TABLE public.accessory_stock_movements OWNER TO postgres;

--
-- Name: accessory_stock_movements_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.accessory_stock_movements_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.accessory_stock_movements_id_seq OWNER TO postgres;

--
-- Name: accessory_stock_movements_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.accessory_stock_movements_id_seq OWNED BY public.accessory_stock_movements.id;


--
-- Name: activity_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.activity_logs (
    id integer NOT NULL,
    user_id integer,
    user_name character varying(255),
    action character varying(50) NOT NULL,
    entity_type character varying(50) NOT NULL,
    entity_id integer,
    entity_name character varying(255),
    details text,
    ip_address character varying(45),
    user_agent text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.activity_logs OWNER TO postgres;

--
-- Name: activity_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.activity_logs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.activity_logs_id_seq OWNER TO postgres;

--
-- Name: activity_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.activity_logs_id_seq OWNED BY public.activity_logs.id;


--
-- Name: ad_alert_settings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ad_alert_settings (
    id integer NOT NULL,
    email_alerts_enabled boolean DEFAULT true,
    email_recipients text DEFAULT ''::text,
    system_notifications boolean DEFAULT true,
    notify_offline_computers boolean DEFAULT true,
    offline_days_threshold integer DEFAULT 30,
    notify_low_disk boolean DEFAULT true,
    low_disk_threshold_gb numeric(10,2) DEFAULT 10,
    notify_agent_errors boolean DEFAULT true,
    notify_disabled_accounts boolean DEFAULT false,
    check_interval_minutes integer DEFAULT 60,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.ad_alert_settings OWNER TO postgres;

--
-- Name: ad_alert_settings_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.ad_alert_settings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.ad_alert_settings_id_seq OWNER TO postgres;

--
-- Name: ad_alert_settings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.ad_alert_settings_id_seq OWNED BY public.ad_alert_settings.id;


--
-- Name: ad_computer_errors; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ad_computer_errors (
    id integer NOT NULL,
    computer_name character varying(255) NOT NULL,
    error_type character varying(100) NOT NULL,
    severity character varying(20) DEFAULT 'warning'::character varying,
    title character varying(255) NOT NULL,
    details text,
    is_resolved boolean DEFAULT false,
    resolved_at timestamp without time zone,
    resolved_by character varying(255),
    email_sent boolean DEFAULT false,
    notification_sent boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.ad_computer_errors OWNER TO postgres;

--
-- Name: ad_computer_errors_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.ad_computer_errors_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.ad_computer_errors_id_seq OWNER TO postgres;

--
-- Name: ad_computer_errors_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.ad_computer_errors_id_seq OWNED BY public.ad_computer_errors.id;


--
-- Name: ad_computers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ad_computers (
    id integer NOT NULL,
    computer_name character varying(255) NOT NULL,
    assigned_employee_id integer,
    notes text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.ad_computers OWNER TO postgres;

--
-- Name: ad_computers_cache; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ad_computers_cache (
    id integer NOT NULL,
    computer_name character varying(255) NOT NULL,
    dns_name character varying(255),
    os character varying(255),
    os_version character varying(100),
    os_sp character varying(100),
    computer_type character varying(50),
    ou character varying(500),
    dn text,
    description text,
    location character varying(255),
    last_logon timestamp without time zone,
    is_active boolean DEFAULT false,
    created_at_ad timestamp without time zone,
    last_changed timestamp without time zone,
    is_enabled boolean DEFAULT true,
    managed_by_name character varying(255),
    managed_by_username character varying(255),
    managed_by_department character varying(255),
    managed_by_email character varying(255),
    synced_at timestamp without time zone DEFAULT now(),
    processor character varying(255),
    ram_gb numeric(10,2),
    disk_size_gb numeric(10,2),
    disk_free_gb numeric(10,2),
    manufacturer character varying(255),
    model character varying(255),
    serial_number character varying(255),
    ip_address character varying(50),
    mac_address character varying(50),
    specs_updated_at timestamp without time zone,
    disks jsonb
);


ALTER TABLE public.ad_computers_cache OWNER TO postgres;

--
-- Name: ad_computers_cache_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.ad_computers_cache_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.ad_computers_cache_id_seq OWNER TO postgres;

--
-- Name: ad_computers_cache_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.ad_computers_cache_id_seq OWNED BY public.ad_computers_cache.id;


--
-- Name: ad_computers_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.ad_computers_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.ad_computers_id_seq OWNER TO postgres;

--
-- Name: ad_computers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.ad_computers_id_seq OWNED BY public.ad_computers.id;


--
-- Name: ad_config; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ad_config (
    id integer NOT NULL,
    domain_name character varying(255) NOT NULL,
    server_url character varying(500) NOT NULL,
    base_dn character varying(500) NOT NULL,
    bind_dn character varying(500) NOT NULL,
    bind_password text NOT NULL,
    search_filter character varying(500) DEFAULT '(&(objectClass=user)(objectCategory=person))'::character varying,
    use_ssl boolean DEFAULT false,
    port integer DEFAULT 389,
    sync_interval_minutes integer DEFAULT 60,
    auto_sync_enabled boolean DEFAULT false,
    auto_create_users boolean DEFAULT false,
    default_role character varying(50) DEFAULT 'user'::character varying,
    sync_employees boolean DEFAULT true,
    last_sync_at timestamp without time zone,
    last_sync_status character varying(50),
    last_sync_message text,
    last_sync_count integer DEFAULT 0,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    users_ou character varying(500),
    default_groups text
);


ALTER TABLE public.ad_config OWNER TO postgres;

--
-- Name: ad_config_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.ad_config_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.ad_config_id_seq OWNER TO postgres;

--
-- Name: ad_config_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.ad_config_id_seq OWNED BY public.ad_config.id;


--
-- Name: ad_groups_ous; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ad_groups_ous (
    id integer NOT NULL,
    ad_guid character varying(255),
    name character varying(255) NOT NULL,
    display_name character varying(255),
    distinguished_name character varying(500),
    description text,
    type character varying(50) NOT NULL,
    member_count integer DEFAULT 0,
    parent_dn character varying(500),
    local_department_id integer,
    is_synced boolean DEFAULT false,
    last_sync_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.ad_groups_ous OWNER TO postgres;

--
-- Name: ad_groups_ous_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.ad_groups_ous_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.ad_groups_ous_id_seq OWNER TO postgres;

--
-- Name: ad_groups_ous_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.ad_groups_ous_id_seq OWNED BY public.ad_groups_ous.id;


--
-- Name: ad_sync_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ad_sync_logs (
    id integer NOT NULL,
    sync_type character varying(50) NOT NULL,
    status character varying(50) NOT NULL,
    total_found integer DEFAULT 0,
    new_imported integer DEFAULT 0,
    updated integer DEFAULT 0,
    errors integer DEFAULT 0,
    error_details text,
    duration_ms integer,
    triggered_by character varying(255),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.ad_sync_logs OWNER TO postgres;

--
-- Name: ad_sync_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.ad_sync_logs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.ad_sync_logs_id_seq OWNER TO postgres;

--
-- Name: ad_sync_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.ad_sync_logs_id_seq OWNED BY public.ad_sync_logs.id;


--
-- Name: ad_users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ad_users (
    id integer NOT NULL,
    ad_guid character varying(255),
    sam_account_name character varying(255),
    user_principal_name character varying(500),
    display_name character varying(255),
    first_name character varying(255),
    last_name character varying(255),
    email character varying(255),
    phone character varying(100),
    mobile character varying(100),
    title character varying(255),
    department character varying(255),
    company character varying(255),
    office character varying(255),
    manager_dn character varying(500),
    distinguished_name character varying(500),
    member_of text,
    is_enabled boolean DEFAULT true,
    when_created timestamp without time zone,
    when_changed timestamp without time zone,
    last_logon timestamp without time zone,
    local_user_id integer,
    local_employee_id integer,
    is_synced_user boolean DEFAULT false,
    is_synced_employee boolean DEFAULT false,
    last_sync_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.ad_users OWNER TO postgres;

--
-- Name: ad_users_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.ad_users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.ad_users_id_seq OWNER TO postgres;

--
-- Name: ad_users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.ad_users_id_seq OWNED BY public.ad_users.id;


--
-- Name: agent_keys; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.agent_keys (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    key_hash character varying(64) NOT NULL,
    key_preview character varying(12) NOT NULL,
    created_by integer,
    last_used timestamp without time zone,
    use_count integer DEFAULT 0,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.agent_keys OWNER TO postgres;

--
-- Name: agent_keys_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.agent_keys_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.agent_keys_id_seq OWNER TO postgres;

--
-- Name: agent_keys_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.agent_keys_id_seq OWNED BY public.agent_keys.id;


--
-- Name: assignment_accessories; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.assignment_accessories (
    id integer NOT NULL,
    assignment_id integer,
    accessory_id integer,
    quantity integer DEFAULT 1,
    serial_number character varying(100),
    condition character varying(50) DEFAULT 'good'::character varying,
    notes text,
    returned boolean DEFAULT false,
    returned_date timestamp without time zone,
    returned_condition character varying(50),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.assignment_accessories OWNER TO postgres;

--
-- Name: assignment_accessories_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.assignment_accessories_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.assignment_accessories_id_seq OWNER TO postgres;

--
-- Name: assignment_accessories_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.assignment_accessories_id_seq OWNED BY public.assignment_accessories.id;


--
-- Name: attendance_records; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.attendance_records (
    id integer NOT NULL,
    device_id integer,
    zk_user_id character varying(50) NOT NULL,
    employee_id integer,
    "timestamp" timestamp without time zone NOT NULL,
    punch_type integer DEFAULT 0,
    status integer DEFAULT 0,
    synced_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.attendance_records OWNER TO postgres;

--
-- Name: attendance_records_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.attendance_records_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.attendance_records_id_seq OWNER TO postgres;

--
-- Name: attendance_records_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.attendance_records_id_seq OWNED BY public.attendance_records.id;


--
-- Name: categories; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.categories (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.categories OWNER TO postgres;

--
-- Name: categories_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.categories_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.categories_id_seq OWNER TO postgres;

--
-- Name: categories_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.categories_id_seq OWNED BY public.categories.id;


--
-- Name: departments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.departments (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    code character varying(50),
    location character varying(255),
    manager_name character varying(255),
    phone character varying(50),
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    ad_ou character varying(500),
    ad_dn character varying(500),
    ad_type character varying(50) DEFAULT 'ou'::character varying,
    is_ad_department boolean DEFAULT false
);


ALTER TABLE public.departments OWNER TO postgres;

--
-- Name: departments_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.departments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.departments_id_seq OWNER TO postgres;

--
-- Name: departments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.departments_id_seq OWNED BY public.departments.id;


--
-- Name: dept_print_budgets; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.dept_print_budgets (
    id integer NOT NULL,
    department_id integer,
    monthly_budget numeric(12,2) DEFAULT 0 NOT NULL,
    period_month date DEFAULT date_trunc('month'::text, (CURRENT_DATE)::timestamp with time zone) NOT NULL,
    spent numeric(12,2) DEFAULT 0,
    currency character varying(10) DEFAULT 'EGP'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.dept_print_budgets OWNER TO postgres;

--
-- Name: dept_print_budgets_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.dept_print_budgets_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.dept_print_budgets_id_seq OWNER TO postgres;

--
-- Name: dept_print_budgets_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.dept_print_budgets_id_seq OWNED BY public.dept_print_budgets.id;


--
-- Name: device_assignments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.device_assignments (
    id integer NOT NULL,
    device_id integer,
    employee_id integer,
    assigned_date date DEFAULT CURRENT_DATE,
    returned_date date,
    windows_username character varying(100),
    windows_password character varying(255),
    email_account character varying(255),
    email_password character varying(255),
    assigned_by character varying(255),
    notes text,
    is_current boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.device_assignments OWNER TO postgres;

--
-- Name: device_assignments_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.device_assignments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.device_assignments_id_seq OWNER TO postgres;

--
-- Name: device_assignments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.device_assignments_id_seq OWNED BY public.device_assignments.id;


--
-- Name: device_types; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.device_types (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    name_ar character varying(100),
    icon character varying(50),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.device_types OWNER TO postgres;

--
-- Name: device_types_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.device_types_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.device_types_id_seq OWNER TO postgres;

--
-- Name: device_types_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.device_types_id_seq OWNED BY public.device_types.id;


--
-- Name: devices; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.devices (
    id integer NOT NULL,
    device_type_id integer,
    asset_tag character varying(100),
    brand character varying(100),
    model character varying(100),
    serial_number character varying(255),
    cpu character varying(100),
    ram character varying(50),
    storage character varying(100),
    os character varying(100),
    ip_address character varying(50),
    mac_address character varying(50),
    purchase_date date,
    warranty_end date,
    purchase_price numeric(10,2),
    supplier character varying(255),
    status character varying(50) DEFAULT 'available'::character varying,
    condition character varying(50) DEFAULT 'good'::character varying,
    location character varying(255),
    notes text,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT status_check CHECK (((status)::text = ANY (ARRAY[('available'::character varying)::text, ('assigned'::character varying)::text, ('maintenance'::character varying)::text, ('retired'::character varying)::text, ('disposed'::character varying)::text])))
);


ALTER TABLE public.devices OWNER TO postgres;

--
-- Name: devices_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.devices_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.devices_id_seq OWNER TO postgres;

--
-- Name: devices_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.devices_id_seq OWNED BY public.devices.id;


--
-- Name: email_accounts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.email_accounts (
    id integer NOT NULL,
    email_address character varying(255) NOT NULL,
    employee_id integer,
    email_type character varying(50) DEFAULT 'work'::character varying,
    password_encrypted text,
    server_incoming character varying(255),
    server_outgoing character varying(255),
    quota_mb integer,
    quota_used_mb integer DEFAULT 0,
    notes text,
    status character varying(50) DEFAULT 'active'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    source character varying(50) DEFAULT 'manual'::character varying,
    domain character varying(255),
    disk_used_mb numeric(10,2) DEFAULT 0,
    last_synced_at timestamp without time zone,
    cpanel_user character varying(255)
);


ALTER TABLE public.email_accounts OWNER TO postgres;

--
-- Name: email_accounts_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.email_accounts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.email_accounts_id_seq OWNER TO postgres;

--
-- Name: email_accounts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.email_accounts_id_seq OWNED BY public.email_accounts.id;


--
-- Name: email_broadcasts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.email_broadcasts (
    id integer NOT NULL,
    subject character varying(500) NOT NULL,
    body text NOT NULL,
    template character varying(50) DEFAULT 'general'::character varying,
    recipients_filter jsonb DEFAULT '{}'::jsonb,
    recipients_count integer DEFAULT 0,
    sent_by character varying(255),
    status character varying(20) DEFAULT 'sent'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.email_broadcasts OWNER TO postgres;

--
-- Name: email_broadcasts_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.email_broadcasts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.email_broadcasts_id_seq OWNER TO postgres;

--
-- Name: email_broadcasts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.email_broadcasts_id_seq OWNED BY public.email_broadcasts.id;


--
-- Name: employees; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.employees (
    id integer NOT NULL,
    employee_code character varying(50),
    full_name character varying(255) NOT NULL,
    department_id integer,
    job_title character varying(255),
    email character varying(255),
    phone character varying(50),
    extension character varying(20),
    hire_date date,
    is_active boolean DEFAULT true NOT NULL,
    notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    ad_guid character varying(255),
    is_ad_employee boolean DEFAULT false
);


ALTER TABLE public.employees OWNER TO postgres;

--
-- Name: employees_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.employees_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.employees_id_seq OWNER TO postgres;

--
-- Name: employees_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.employees_id_seq OWNED BY public.employees.id;


--
-- Name: guide_steps; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.guide_steps (
    id integer NOT NULL,
    guide_id integer,
    step_number integer NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    image_path character varying(500),
    notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.guide_steps OWNER TO postgres;

--
-- Name: guide_steps_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.guide_steps_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.guide_steps_id_seq OWNER TO postgres;

--
-- Name: guide_steps_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.guide_steps_id_seq OWNED BY public.guide_steps.id;


--
-- Name: hosting_config; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hosting_config (
    id integer NOT NULL,
    server_url character varying(500) DEFAULT ''::character varying NOT NULL,
    port integer DEFAULT 2087,
    username character varying(255) DEFAULT ''::character varying NOT NULL,
    api_token text DEFAULT ''::text NOT NULL,
    cpanel_user character varying(255) DEFAULT ''::character varying,
    domain character varying(255) DEFAULT ''::character varying NOT NULL,
    use_ssl boolean DEFAULT true,
    auto_sync_enabled boolean DEFAULT false,
    sync_interval_minutes integer DEFAULT 60,
    last_sync_at timestamp without time zone,
    last_sync_status character varying(50),
    last_sync_message text,
    last_sync_count integer DEFAULT 0,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    alert_threshold_percent integer DEFAULT 85,
    alert_email character varying(500) DEFAULT ''::character varying,
    alert_enabled boolean DEFAULT true
);


ALTER TABLE public.hosting_config OWNER TO postgres;

--
-- Name: hosting_config_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.hosting_config_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.hosting_config_id_seq OWNER TO postgres;

--
-- Name: hosting_config_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.hosting_config_id_seq OWNED BY public.hosting_config.id;


--
-- Name: hosting_sync_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hosting_sync_logs (
    id integer NOT NULL,
    sync_type character varying(50) DEFAULT 'emails'::character varying,
    total_found integer DEFAULT 0,
    new_count integer DEFAULT 0,
    updated_count integer DEFAULT 0,
    error_count integer DEFAULT 0,
    status character varying(50),
    message text,
    details jsonb,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.hosting_sync_logs OWNER TO postgres;

--
-- Name: hosting_sync_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.hosting_sync_logs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.hosting_sync_logs_id_seq OWNER TO postgres;

--
-- Name: hosting_sync_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.hosting_sync_logs_id_seq OWNED BY public.hosting_sync_logs.id;


--
-- Name: it_access_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.it_access_logs (
    id integer NOT NULL,
    user_id integer,
    action_type character varying(100),
    resource_type character varying(100),
    resource_id integer,
    details text,
    ip_address character varying(45),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.it_access_logs OWNER TO postgres;

--
-- Name: it_access_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.it_access_logs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.it_access_logs_id_seq OWNER TO postgres;

--
-- Name: it_access_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.it_access_logs_id_seq OWNED BY public.it_access_logs.id;


--
-- Name: license_assignments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.license_assignments (
    id integer NOT NULL,
    license_id integer NOT NULL,
    device_id integer,
    employee_id integer,
    license_key text,
    assigned_date date DEFAULT CURRENT_DATE,
    returned_date date,
    is_current boolean DEFAULT true,
    assigned_by character varying(255),
    notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.license_assignments OWNER TO postgres;

--
-- Name: license_assignments_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.license_assignments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.license_assignments_id_seq OWNER TO postgres;

--
-- Name: license_assignments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.license_assignments_id_seq OWNED BY public.license_assignments.id;


--
-- Name: licenses; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.licenses (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    vendor character varying(100) NOT NULL,
    version character varying(100),
    type character varying(50) DEFAULT 'software'::character varying NOT NULL,
    key_type character varying(50) DEFAULT 'volume'::character varying,
    license_key text,
    total_quantity integer DEFAULT 1 NOT NULL,
    purchase_date date,
    expiry_date date,
    cost_per_unit numeric(10,2),
    currency character varying(10) DEFAULT 'EGP'::character varying,
    notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT key_type_check CHECK (((key_type)::text = ANY (ARRAY[('oem'::character varying)::text, ('volume'::character varying)::text, ('subscription'::character varying)::text, ('perpetual'::character varying)::text]))),
    CONSTRAINT license_type_check CHECK (((type)::text = ANY (ARRAY[('windows'::character varying)::text, ('office'::character varying)::text, ('server'::character varying)::text, ('antivirus'::character varying)::text, ('cad'::character varying)::text, ('erp'::character varying)::text, ('other'::character varying)::text])))
);


ALTER TABLE public.licenses OWNER TO postgres;

--
-- Name: licenses_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.licenses_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.licenses_id_seq OWNER TO postgres;

--
-- Name: licenses_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.licenses_id_seq OWNED BY public.licenses.id;


--
-- Name: maintenance_records; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.maintenance_records (
    id integer NOT NULL,
    device_id integer,
    maintenance_type character varying(100),
    description text,
    start_date date DEFAULT CURRENT_DATE,
    end_date date,
    performed_by character varying(255),
    cost numeric(10,2),
    status character varying(50) DEFAULT 'pending'::character varying,
    notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT maintenance_status_check CHECK (((status)::text = ANY (ARRAY[('pending'::character varying)::text, ('in_progress'::character varying)::text, ('completed'::character varying)::text, ('cancelled'::character varying)::text])))
);


ALTER TABLE public.maintenance_records OWNER TO postgres;

--
-- Name: maintenance_records_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.maintenance_records_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.maintenance_records_id_seq OWNER TO postgres;

--
-- Name: maintenance_records_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.maintenance_records_id_seq OWNED BY public.maintenance_records.id;


--
-- Name: maintenance_schedules; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.maintenance_schedules (
    id integer NOT NULL,
    device_id integer,
    title character varying(255) NOT NULL,
    description text,
    interval_days integer DEFAULT 90 NOT NULL,
    last_done date,
    next_due date NOT NULL,
    assigned_to integer,
    is_active boolean DEFAULT true,
    auto_create_task boolean DEFAULT true,
    notify_days_before integer DEFAULT 7,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    last_task_created_for date
);


ALTER TABLE public.maintenance_schedules OWNER TO postgres;

--
-- Name: maintenance_schedules_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.maintenance_schedules_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.maintenance_schedules_id_seq OWNER TO postgres;

--
-- Name: maintenance_schedules_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.maintenance_schedules_id_seq OWNED BY public.maintenance_schedules.id;


--
-- Name: maintenance_types; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.maintenance_types (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    name_ar character varying(255) NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.maintenance_types OWNER TO postgres;

--
-- Name: maintenance_types_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.maintenance_types_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.maintenance_types_id_seq OWNER TO postgres;

--
-- Name: maintenance_types_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.maintenance_types_id_seq OWNED BY public.maintenance_types.id;


--
-- Name: network_ips; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.network_ips (
    id integer NOT NULL,
    ip_address character varying(45) NOT NULL,
    subnet_mask character varying(45),
    gateway character varying(45),
    vlan character varying(50),
    mac_address character varying(17),
    device_type character varying(100),
    assigned_to character varying(255),
    location character varying(255),
    notes text,
    status character varying(50) DEFAULT 'available'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    hostname character varying(255),
    ad_computer_id integer,
    employee_id integer,
    department_id integer,
    last_seen timestamp with time zone,
    is_ad_synced boolean DEFAULT false,
    ad_username character varying(255),
    os character varying(255)
);


ALTER TABLE public.network_ips OWNER TO postgres;

--
-- Name: network_ips_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.network_ips_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.network_ips_id_seq OWNER TO postgres;

--
-- Name: network_ips_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.network_ips_id_seq OWNED BY public.network_ips.id;


--
-- Name: notification_preferences; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.notification_preferences (
    id integer NOT NULL,
    license_expiry boolean DEFAULT true,
    warranty_expiry boolean DEFAULT true,
    contract_expiry boolean DEFAULT true,
    sla_breach boolean DEFAULT true,
    server_health boolean DEFAULT true,
    email_quota boolean DEFAULT true,
    expiry_days_before integer DEFAULT 30,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    switch_alerts_email boolean DEFAULT true,
    switch_alerts_telegram boolean DEFAULT false,
    switch_telegram_bot_token character varying(255) DEFAULT ''::character varying,
    switch_telegram_chat_id character varying(255) DEFAULT ''::character varying,
    switch_daily_report boolean DEFAULT false,
    switch_daily_report_hour integer DEFAULT 8,
    switch_notify_offline boolean DEFAULT true,
    switch_notify_online boolean DEFAULT true,
    switch_notify_port_down boolean DEFAULT true,
    switch_notify_port_up boolean DEFAULT false
);


ALTER TABLE public.notification_preferences OWNER TO postgres;

--
-- Name: notification_preferences_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.notification_preferences_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.notification_preferences_id_seq OWNER TO postgres;

--
-- Name: notification_preferences_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.notification_preferences_id_seq OWNED BY public.notification_preferences.id;


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.notifications (
    id integer NOT NULL,
    type character varying(50) NOT NULL,
    title character varying(255) NOT NULL,
    message text NOT NULL,
    link character varying(255),
    ref_id integer,
    is_read boolean DEFAULT false NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    user_id integer
);


ALTER TABLE public.notifications OWNER TO postgres;

--
-- Name: notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.notifications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.notifications_id_seq OWNER TO postgres;

--
-- Name: notifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.notifications_id_seq OWNED BY public.notifications.id;


--
-- Name: offboarding_checklists; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.offboarding_checklists (
    id integer NOT NULL,
    employee_id integer,
    employee_name character varying(255),
    department_name character varying(255),
    job_title character varying(255),
    initiated_by integer,
    initiated_by_name character varying(255),
    last_working_day date,
    status character varying(20) DEFAULT 'in_progress'::character varying,
    notes text,
    created_at timestamp without time zone DEFAULT now(),
    completed_at timestamp without time zone
);


ALTER TABLE public.offboarding_checklists OWNER TO postgres;

--
-- Name: offboarding_checklists_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.offboarding_checklists_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.offboarding_checklists_id_seq OWNER TO postgres;

--
-- Name: offboarding_checklists_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.offboarding_checklists_id_seq OWNED BY public.offboarding_checklists.id;


--
-- Name: offboarding_items; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.offboarding_items (
    id integer NOT NULL,
    checklist_id integer,
    category character varying(50),
    item_type character varying(100),
    ref_id integer,
    title text NOT NULL,
    description text,
    status character varying(20) DEFAULT 'pending'::character varying,
    completed_by integer,
    completed_by_name character varying(255),
    completed_at timestamp without time zone,
    notes text,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.offboarding_items OWNER TO postgres;

--
-- Name: offboarding_items_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.offboarding_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.offboarding_items_id_seq OWNER TO postgres;

--
-- Name: offboarding_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.offboarding_items_id_seq OWNED BY public.offboarding_items.id;


--
-- Name: omada_aps; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.omada_aps (
    id integer NOT NULL,
    mac character varying(50) NOT NULL,
    name character varying(255),
    ip_address character varying(50),
    model character varying(100),
    firmware character varying(100),
    status integer DEFAULT 0,
    clients_count integer DEFAULT 0,
    uptime bigint DEFAULT 0,
    tx_bytes bigint DEFAULT 0,
    rx_bytes bigint DEFAULT 0,
    cpu_used integer DEFAULT 0,
    mem_used integer DEFAULT 0,
    site_id character varying(255),
    site_name character varying(255),
    channel_2g integer,
    channel_5g integer,
    tx_power_2g integer,
    tx_power_5g integer,
    radio_mode_2g character varying(50),
    radio_mode_5g character varying(50),
    led_setting integer,
    mesh_role character varying(50),
    uplink_mac character varying(50),
    last_seen_at timestamp with time zone,
    synced_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.omada_aps OWNER TO postgres;

--
-- Name: omada_aps_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.omada_aps_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.omada_aps_id_seq OWNER TO postgres;

--
-- Name: omada_aps_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.omada_aps_id_seq OWNED BY public.omada_aps.id;


--
-- Name: omada_client_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.omada_client_history (
    id integer NOT NULL,
    mac character varying(50) NOT NULL,
    hostname character varying(255),
    ip_address character varying(50),
    ssid character varying(255),
    ap_mac character varying(50),
    ap_name character varying(255),
    signal_level integer DEFAULT 0,
    rx_rate bigint DEFAULT 0,
    tx_rate bigint DEFAULT 0,
    traffic_down bigint DEFAULT 0,
    traffic_up bigint DEFAULT 0,
    site_id character varying(255),
    site_name character varying(255),
    os character varying(100),
    band character varying(20),
    wifi_mode character varying(50),
    channel integer,
    seen_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.omada_client_history OWNER TO postgres;

--
-- Name: omada_client_history_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.omada_client_history_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.omada_client_history_id_seq OWNER TO postgres;

--
-- Name: omada_client_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.omada_client_history_id_seq OWNED BY public.omada_client_history.id;


--
-- Name: omada_clients; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.omada_clients (
    id integer NOT NULL,
    mac character varying(50) NOT NULL,
    hostname character varying(255),
    ip_address character varying(50),
    ssid character varying(255),
    ap_mac character varying(50),
    ap_name character varying(255),
    signal_level integer DEFAULT 0,
    signal_rank integer DEFAULT 0,
    rx_rate bigint DEFAULT 0,
    tx_rate bigint DEFAULT 0,
    traffic_down bigint DEFAULT 0,
    traffic_up bigint DEFAULT 0,
    uptime bigint DEFAULT 0,
    active boolean DEFAULT true,
    site_id character varying(255),
    site_name character varying(255),
    last_seen_at timestamp with time zone DEFAULT now(),
    os character varying(100),
    device_type character varying(100),
    device_category character varying(100),
    band character varying(20),
    wifi_mode character varying(50),
    channel integer,
    radio_id integer,
    vlan_id integer,
    synced_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.omada_clients OWNER TO postgres;

--
-- Name: omada_clients_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.omada_clients_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.omada_clients_id_seq OWNER TO postgres;

--
-- Name: omada_clients_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.omada_clients_id_seq OWNED BY public.omada_clients.id;


--
-- Name: omada_config; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.omada_config (
    id integer NOT NULL,
    controller_url character varying(500) NOT NULL,
    omadac_id character varying(255),
    client_id character varying(255),
    client_secret text,
    username character varying(255),
    password text,
    site_name character varying(255) DEFAULT 'Default'::character varying,
    site_id character varying(255),
    is_active boolean DEFAULT true,
    last_sync_at timestamp with time zone,
    last_sync_status character varying(50),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.omada_config OWNER TO postgres;

--
-- Name: omada_config_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.omada_config_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.omada_config_id_seq OWNER TO postgres;

--
-- Name: omada_config_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.omada_config_id_seq OWNED BY public.omada_config.id;


--
-- Name: onboarding_requests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.onboarding_requests (
    id integer NOT NULL,
    employee_id integer,
    employee_name character varying(255),
    status character varying(50) DEFAULT 'pending'::character varying,
    steps jsonb DEFAULT '[]'::jsonb,
    created_by integer,
    created_at timestamp without time zone DEFAULT now(),
    completed_at timestamp without time zone,
    dept_name character varying(255),
    job_title character varying(255)
);


ALTER TABLE public.onboarding_requests OWNER TO postgres;

--
-- Name: onboarding_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.onboarding_requests_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.onboarding_requests_id_seq OWNER TO postgres;

--
-- Name: onboarding_requests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.onboarding_requests_id_seq OWNED BY public.onboarding_requests.id;


--
-- Name: onboarding_settings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.onboarding_settings (
    id integer NOT NULL,
    key character varying(100) NOT NULL,
    value text,
    label character varying(255),
    description text,
    setting_type character varying(50) DEFAULT 'text'::character varying,
    category character varying(50) DEFAULT 'general'::character varying,
    sort_order integer DEFAULT 0,
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.onboarding_settings OWNER TO postgres;

--
-- Name: onboarding_settings_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.onboarding_settings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.onboarding_settings_id_seq OWNER TO postgres;

--
-- Name: onboarding_settings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.onboarding_settings_id_seq OWNED BY public.onboarding_settings.id;


--
-- Name: onboarding_templates; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.onboarding_templates (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    department_id integer,
    ad_groups text,
    email_format character varying(100),
    default_devices text,
    notes text,
    is_default boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.onboarding_templates OWNER TO postgres;

--
-- Name: onboarding_templates_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.onboarding_templates_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.onboarding_templates_id_seq OWNER TO postgres;

--
-- Name: onboarding_templates_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.onboarding_templates_id_seq OWNED BY public.onboarding_templates.id;


--
-- Name: password_vault; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.password_vault (
    id integer NOT NULL,
    title character varying(255) NOT NULL,
    username character varying(255),
    password_encrypted text NOT NULL,
    url character varying(500),
    category character varying(100),
    service_type character varying(100),
    notes text,
    tags text,
    is_favorite boolean DEFAULT false,
    last_used timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.password_vault OWNER TO postgres;

--
-- Name: password_vault_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.password_vault_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.password_vault_id_seq OWNER TO postgres;

--
-- Name: password_vault_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.password_vault_id_seq OWNED BY public.password_vault.id;


--
-- Name: print_policies; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.print_policies (
    id integer NOT NULL,
    name character varying(200) NOT NULL,
    department_id integer,
    user_pattern character varying(200),
    color_allowed boolean DEFAULT true,
    duplex_required boolean DEFAULT false,
    daily_page_limit integer,
    monthly_page_limit integer,
    allowed_hours_start time without time zone,
    allowed_hours_end time without time zone,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.print_policies OWNER TO postgres;

--
-- Name: print_policies_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.print_policies_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.print_policies_id_seq OWNER TO postgres;

--
-- Name: print_policies_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.print_policies_id_seq OWNED BY public.print_policies.id;


--
-- Name: print_quotas; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.print_quotas (
    id integer NOT NULL,
    department_id integer NOT NULL,
    monthly_limit integer DEFAULT 1000,
    current_usage integer DEFAULT 0,
    color_limit integer DEFAULT 200,
    color_usage integer DEFAULT 0,
    period_start date,
    period_end date,
    status character varying(50) DEFAULT 'active'::character varying,
    alert_threshold integer DEFAULT 80,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    CONSTRAINT print_quotas_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'exceeded'::character varying, 'disabled'::character varying])::text[])))
);


ALTER TABLE public.print_quotas OWNER TO postgres;

--
-- Name: print_quotas_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.print_quotas_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.print_quotas_id_seq OWNER TO postgres;

--
-- Name: print_quotas_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.print_quotas_id_seq OWNED BY public.print_quotas.id;


--
-- Name: printer_cost_settings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.printer_cost_settings (
    id integer NOT NULL,
    printer_id integer,
    bw_cost_per_page numeric(10,4) DEFAULT 0.05 NOT NULL,
    color_cost_per_page numeric(10,4) DEFAULT 0.25 NOT NULL,
    currency character varying(10) DEFAULT 'EGP'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.printer_cost_settings OWNER TO postgres;

--
-- Name: printer_cost_settings_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.printer_cost_settings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.printer_cost_settings_id_seq OWNER TO postgres;

--
-- Name: printer_cost_settings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.printer_cost_settings_id_seq OWNED BY public.printer_cost_settings.id;


--
-- Name: printer_live_status; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.printer_live_status (
    id integer NOT NULL,
    printer_id integer,
    reachable boolean DEFAULT false,
    status character varying(30) DEFAULT 'unknown'::character varying,
    status_detail text,
    printer_status character varying(30),
    error_states jsonb DEFAULT '[]'::jsonb,
    toner_levels jsonb DEFAULT '[]'::jsonb,
    page_count integer,
    sys_descr text,
    sys_name character varying(255),
    raw_data jsonb,
    polled_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.printer_live_status OWNER TO postgres;

--
-- Name: printer_live_status_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.printer_live_status_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.printer_live_status_id_seq OWNER TO postgres;

--
-- Name: printer_live_status_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.printer_live_status_id_seq OWNED BY public.printer_live_status.id;


--
-- Name: printer_maintenance_log; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.printer_maintenance_log (
    id integer NOT NULL,
    printer_id integer NOT NULL,
    maintenance_type character varying(100) NOT NULL,
    description text,
    performed_by character varying(255),
    cost numeric(10,2),
    performed_at timestamp without time zone DEFAULT now(),
    next_maintenance date,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.printer_maintenance_log OWNER TO postgres;

--
-- Name: printer_maintenance_log_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.printer_maintenance_log_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.printer_maintenance_log_id_seq OWNER TO postgres;

--
-- Name: printer_maintenance_log_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.printer_maintenance_log_id_seq OWNED BY public.printer_maintenance_log.id;


--
-- Name: printer_maintenance_schedule; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.printer_maintenance_schedule (
    id integer NOT NULL,
    printer_id integer NOT NULL,
    maintenance_type character varying(100) NOT NULL,
    interval_days integer,
    interval_pages integer,
    last_performed timestamp without time zone,
    next_due timestamp without time zone,
    vendor_id integer,
    notes text,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.printer_maintenance_schedule OWNER TO postgres;

--
-- Name: printer_maintenance_schedule_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.printer_maintenance_schedule_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.printer_maintenance_schedule_id_seq OWNER TO postgres;

--
-- Name: printer_maintenance_schedule_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.printer_maintenance_schedule_id_seq OWNED BY public.printer_maintenance_schedule.id;


--
-- Name: printer_print_jobs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.printer_print_jobs (
    id integer NOT NULL,
    printer_id integer,
    job_id character varying(100),
    username character varying(255),
    document_name text,
    pages integer DEFAULT 0,
    color_pages integer DEFAULT 0,
    bw_pages integer DEFAULT 0,
    job_status character varying(50) DEFAULT 'completed'::character varying,
    started_at timestamp without time zone,
    completed_at timestamp without time zone,
    source character varying(30) DEFAULT 'ipp'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    copies integer DEFAULT 1,
    sides character varying(50),
    color_mode character varying(50),
    client_host character varying(255),
    CONSTRAINT job_source_check CHECK (((source)::text = ANY ((ARRAY['ipp'::character varying, 'print_server'::character varying, 'manual'::character varying])::text[])))
);


ALTER TABLE public.printer_print_jobs OWNER TO postgres;

--
-- Name: printer_print_jobs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.printer_print_jobs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.printer_print_jobs_id_seq OWNER TO postgres;

--
-- Name: printer_print_jobs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.printer_print_jobs_id_seq OWNED BY public.printer_print_jobs.id;


--
-- Name: printer_snmp_config; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.printer_snmp_config (
    id integer NOT NULL,
    printer_id integer,
    community character varying(100) DEFAULT 'public'::character varying NOT NULL,
    snmp_version character varying(10) DEFAULT 'v2c'::character varying NOT NULL,
    port integer DEFAULT 161,
    ipp_enabled boolean DEFAULT true,
    ipp_port integer DEFAULT 631,
    enabled boolean DEFAULT true,
    last_error text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT snmp_version_check CHECK (((snmp_version)::text = ANY ((ARRAY['v1'::character varying, 'v2c'::character varying])::text[])))
);


ALTER TABLE public.printer_snmp_config OWNER TO postgres;

--
-- Name: printer_snmp_config_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.printer_snmp_config_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.printer_snmp_config_id_seq OWNER TO postgres;

--
-- Name: printer_snmp_config_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.printer_snmp_config_id_seq OWNED BY public.printer_snmp_config.id;


--
-- Name: printer_status_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.printer_status_history (
    id integer NOT NULL,
    printer_id integer,
    status character varying(30),
    reachable boolean,
    toner_levels jsonb DEFAULT '[]'::jsonb,
    page_count integer,
    error_code text,
    recorded_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.printer_status_history OWNER TO postgres;

--
-- Name: printer_status_history_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.printer_status_history_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.printer_status_history_id_seq OWNER TO postgres;

--
-- Name: printer_status_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.printer_status_history_id_seq OWNED BY public.printer_status_history.id;


--
-- Name: printer_supplies; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.printer_supplies (
    id integer NOT NULL,
    printer_id integer NOT NULL,
    supply_type character varying(50) NOT NULL,
    color character varying(50) DEFAULT 'black'::character varying,
    model_number character varying(255),
    current_level integer DEFAULT 100,
    status character varying(50) DEFAULT 'ok'::character varying,
    installed_at timestamp without time zone,
    expected_yield integer,
    pages_printed_since integer DEFAULT 0,
    cost numeric(10,2),
    notes text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    CONSTRAINT printer_supplies_status_check CHECK (((status)::text = ANY ((ARRAY['ok'::character varying, 'low'::character varying, 'critical'::character varying, 'empty'::character varying, 'replaced'::character varying])::text[]))),
    CONSTRAINT printer_supplies_supply_type_check CHECK (((supply_type)::text = ANY ((ARRAY['toner'::character varying, 'ink'::character varying, 'drum'::character varying, 'fuser'::character varying, 'maintenance_kit'::character varying])::text[])))
);


ALTER TABLE public.printer_supplies OWNER TO postgres;

--
-- Name: printer_supplies_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.printer_supplies_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.printer_supplies_id_seq OWNER TO postgres;

--
-- Name: printer_supplies_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.printer_supplies_id_seq OWNED BY public.printer_supplies.id;


--
-- Name: printers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.printers (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    model character varying(255),
    brand character varying(255),
    serial_number character varying(255),
    ip_address character varying(45),
    location character varying(255),
    department_id integer,
    type character varying(50) DEFAULT 'laser'::character varying,
    color_support boolean DEFAULT false,
    connection_type character varying(50) DEFAULT 'network'::character varying,
    status character varying(50) DEFAULT 'active'::character varying,
    purchase_date date,
    warranty_end date,
    total_pages_printed integer DEFAULT 0,
    monthly_duty_cycle integer,
    notes text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    CONSTRAINT printers_connection_type_check CHECK (((connection_type)::text = ANY ((ARRAY['network'::character varying, 'usb'::character varying, 'wireless'::character varying, 'bluetooth'::character varying])::text[]))),
    CONSTRAINT printers_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'inactive'::character varying, 'maintenance'::character varying, 'retired'::character varying])::text[]))),
    CONSTRAINT printers_type_check CHECK (((type)::text = ANY ((ARRAY['laser'::character varying, 'inkjet'::character varying, 'thermal'::character varying, 'dot_matrix'::character varying, 'multifunction'::character varying])::text[])))
);


ALTER TABLE public.printers OWNER TO postgres;

--
-- Name: printers_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.printers_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.printers_id_seq OWNER TO postgres;

--
-- Name: printers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.printers_id_seq OWNED BY public.printers.id;


--
-- Name: products; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.products (
    id integer NOT NULL,
    code character varying(100) NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    category_id integer,
    unit character varying(50) DEFAULT 'قطعة'::character varying,
    unit_price numeric(10,2) DEFAULT 0,
    current_stock integer DEFAULT 0,
    min_stock_alert integer DEFAULT 10,
    image_url text,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    name_ar character varying(255)
);


ALTER TABLE public.products OWNER TO postgres;

--
-- Name: products_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.products_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.products_id_seq OWNER TO postgres;

--
-- Name: products_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.products_id_seq OWNED BY public.products.id;


--
-- Name: proxmox_alerts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.proxmox_alerts (
    id integer NOT NULL,
    config_id integer,
    alert_type character varying(50) NOT NULL,
    severity character varying(20) DEFAULT 'warning'::character varying,
    message text NOT NULL,
    resource_id character varying(100),
    resource_name character varying(200),
    threshold_value numeric(10,2),
    current_value numeric(10,2),
    is_read boolean DEFAULT false,
    resolved_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.proxmox_alerts OWNER TO postgres;

--
-- Name: proxmox_alerts_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.proxmox_alerts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.proxmox_alerts_id_seq OWNER TO postgres;

--
-- Name: proxmox_alerts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.proxmox_alerts_id_seq OWNED BY public.proxmox_alerts.id;


--
-- Name: proxmox_config; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.proxmox_config (
    id integer NOT NULL,
    label character varying(100) DEFAULT 'Proxmox Server'::character varying,
    host character varying(255) NOT NULL,
    port integer DEFAULT 8006,
    token_id character varying(255) NOT NULL,
    token_secret text NOT NULL,
    node_name character varying(100),
    verify_ssl boolean DEFAULT false,
    is_active boolean DEFAULT true,
    created_by integer,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.proxmox_config OWNER TO postgres;

--
-- Name: proxmox_config_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.proxmox_config_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.proxmox_config_id_seq OWNER TO postgres;

--
-- Name: proxmox_config_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.proxmox_config_id_seq OWNED BY public.proxmox_config.id;


--
-- Name: proxmox_snapshots; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.proxmox_snapshots (
    id integer NOT NULL,
    config_id integer,
    snapshot_type character varying(50) NOT NULL,
    data jsonb NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.proxmox_snapshots OWNER TO postgres;

--
-- Name: proxmox_snapshots_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.proxmox_snapshots_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.proxmox_snapshots_id_seq OWNER TO postgres;

--
-- Name: proxmox_snapshots_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.proxmox_snapshots_id_seq OWNED BY public.proxmox_snapshots.id;


--
-- Name: proxmox_thresholds; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.proxmox_thresholds (
    id integer NOT NULL,
    config_id integer,
    metric character varying(50) NOT NULL,
    warning_threshold numeric(5,2) DEFAULT 80.00,
    critical_threshold numeric(5,2) DEFAULT 95.00,
    enabled boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.proxmox_thresholds OWNER TO postgres;

--
-- Name: proxmox_thresholds_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.proxmox_thresholds_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.proxmox_thresholds_id_seq OWNER TO postgres;

--
-- Name: proxmox_thresholds_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.proxmox_thresholds_id_seq OWNED BY public.proxmox_thresholds.id;


--
-- Name: security_settings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.security_settings (
    id integer NOT NULL,
    min_password_length integer DEFAULT 8,
    require_uppercase boolean DEFAULT true,
    require_numbers boolean DEFAULT true,
    require_special_chars boolean DEFAULT false,
    session_timeout_minutes integer DEFAULT 480,
    max_login_attempts integer DEFAULT 5,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.security_settings OWNER TO postgres;

--
-- Name: security_settings_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.security_settings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.security_settings_id_seq OWNER TO postgres;

--
-- Name: security_settings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.security_settings_id_seq OWNED BY public.security_settings.id;


--
-- Name: server_health_alerts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.server_health_alerts (
    id integer NOT NULL,
    server_id integer NOT NULL,
    alert_type character varying(50) NOT NULL,
    severity character varying(20) DEFAULT 'warning'::character varying NOT NULL,
    metric_value numeric(8,2),
    threshold numeric(8,2),
    message text NOT NULL,
    details jsonb,
    is_read boolean DEFAULT false,
    is_resolved boolean DEFAULT false,
    resolved_at timestamp without time zone,
    notification_sent boolean DEFAULT false,
    email_sent boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.server_health_alerts OWNER TO postgres;

--
-- Name: server_health_alerts_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.server_health_alerts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.server_health_alerts_id_seq OWNER TO postgres;

--
-- Name: server_health_alerts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.server_health_alerts_id_seq OWNED BY public.server_health_alerts.id;


--
-- Name: server_health_snapshots; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.server_health_snapshots (
    id integer NOT NULL,
    server_id integer NOT NULL,
    cpu_percent numeric(5,2),
    ram_total_gb numeric(10,2),
    ram_used_gb numeric(10,2),
    ram_percent numeric(5,2),
    disk_total_gb numeric(10,2),
    disk_used_gb numeric(10,2),
    disk_percent numeric(5,2),
    uptime_seconds bigint,
    load_avg text,
    source character varying(20) DEFAULT 'agent'::character varying,
    recorded_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.server_health_snapshots OWNER TO postgres;

--
-- Name: server_health_snapshots_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.server_health_snapshots_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.server_health_snapshots_id_seq OWNER TO postgres;

--
-- Name: server_health_snapshots_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.server_health_snapshots_id_seq OWNED BY public.server_health_snapshots.id;


--
-- Name: server_remote_access_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.server_remote_access_logs (
    id integer NOT NULL,
    server_id integer NOT NULL,
    accessed_by character varying(255) NOT NULL,
    user_id integer,
    access_type character varying(50) DEFAULT 'SSH'::character varying,
    access_start timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    access_end timestamp without time zone,
    duration_minutes integer,
    purpose text,
    status character varying(20) DEFAULT 'success'::character varying,
    notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.server_remote_access_logs OWNER TO postgres;

--
-- Name: server_remote_access_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.server_remote_access_logs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.server_remote_access_logs_id_seq OWNER TO postgres;

--
-- Name: server_remote_access_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.server_remote_access_logs_id_seq OWNED BY public.server_remote_access_logs.id;


--
-- Name: servers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.servers (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    hostname character varying(255),
    public_ip character varying(45),
    private_ip character varying(45),
    ssh_port integer DEFAULT 22,
    server_type character varying(100),
    provider character varying(255),
    location character varying(255),
    os character varying(255),
    cpu character varying(255),
    ram character varying(100),
    storage character varying(255),
    username character varying(255),
    password_encrypted text,
    ssh_key text,
    notes text,
    status character varying(50) DEFAULT 'active'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    proxmox_vmid integer,
    proxmox_node character varying(100) DEFAULT NULL::character varying
);


ALTER TABLE public.servers OWNER TO postgres;

--
-- Name: servers_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.servers_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.servers_id_seq OWNER TO postgres;

--
-- Name: servers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.servers_id_seq OWNED BY public.servers.id;


--
-- Name: sla_breaches; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sla_breaches (
    id integer NOT NULL,
    ticket_id integer,
    breach_type character varying(50) NOT NULL,
    policy_id integer,
    target_minutes integer,
    actual_minutes integer,
    breached_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    escalated boolean DEFAULT false,
    escalated_to integer,
    notes text
);


ALTER TABLE public.sla_breaches OWNER TO postgres;

--
-- Name: sla_breaches_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.sla_breaches_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.sla_breaches_id_seq OWNER TO postgres;

--
-- Name: sla_breaches_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.sla_breaches_id_seq OWNED BY public.sla_breaches.id;


--
-- Name: sla_policies; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sla_policies (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    priority character varying(50) NOT NULL,
    response_time_minutes integer DEFAULT 60 NOT NULL,
    resolution_time_minutes integer DEFAULT 480 NOT NULL,
    escalation_enabled boolean DEFAULT true,
    escalation_after_minutes integer DEFAULT 120,
    escalation_to integer,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.sla_policies OWNER TO postgres;

--
-- Name: sla_policies_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.sla_policies_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.sla_policies_id_seq OWNER TO postgres;

--
-- Name: sla_policies_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.sla_policies_id_seq OWNED BY public.sla_policies.id;


--
-- Name: stock_movements; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.stock_movements (
    id integer NOT NULL,
    product_id integer NOT NULL,
    movement_type character varying(20) NOT NULL,
    quantity integer NOT NULL,
    reason character varying(255),
    notes text,
    user_id integer,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT stock_movements_movement_type_check CHECK (((movement_type)::text = ANY (ARRAY[('in'::character varying)::text, ('out'::character varying)::text])))
);


ALTER TABLE public.stock_movements OWNER TO postgres;

--
-- Name: stock_movements_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.stock_movements_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.stock_movements_id_seq OWNER TO postgres;

--
-- Name: stock_movements_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.stock_movements_id_seq OWNED BY public.stock_movements.id;


--
-- Name: subscriptions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.subscriptions (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    provider character varying(255),
    subscription_type character varying(100),
    cost numeric(10,2),
    billing_cycle character varying(50) DEFAULT 'monthly'::character varying,
    start_date date,
    end_date date,
    auto_renew boolean DEFAULT false,
    login_url character varying(500),
    username character varying(255),
    password_encrypted text,
    notes text,
    status character varying(50) DEFAULT 'active'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.subscriptions OWNER TO postgres;

--
-- Name: subscriptions_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.subscriptions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.subscriptions_id_seq OWNER TO postgres;

--
-- Name: subscriptions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.subscriptions_id_seq OWNED BY public.subscriptions.id;


--
-- Name: switch_alerts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.switch_alerts (
    id integer NOT NULL,
    switch_id integer NOT NULL,
    if_index integer,
    if_name character varying(255),
    alert_type character varying(50) NOT NULL,
    message text,
    is_resolved boolean DEFAULT false,
    is_read boolean DEFAULT false,
    resolved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.switch_alerts OWNER TO postgres;

--
-- Name: switch_alerts_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.switch_alerts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.switch_alerts_id_seq OWNER TO postgres;

--
-- Name: switch_alerts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.switch_alerts_id_seq OWNED BY public.switch_alerts.id;


--
-- Name: switch_port_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.switch_port_history (
    id integer NOT NULL,
    switch_id integer NOT NULL,
    if_index integer NOT NULL,
    in_octets bigint DEFAULT 0,
    out_octets bigint DEFAULT 0,
    in_errors bigint DEFAULT 0,
    out_errors bigint DEFAULT 0,
    polled_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.switch_port_history OWNER TO postgres;

--
-- Name: switch_port_history_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.switch_port_history_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.switch_port_history_id_seq OWNER TO postgres;

--
-- Name: switch_port_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.switch_port_history_id_seq OWNED BY public.switch_port_history.id;


--
-- Name: switch_ports; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.switch_ports (
    id integer NOT NULL,
    switch_id integer NOT NULL,
    if_index integer NOT NULL,
    if_name character varying(255),
    if_alias character varying(255),
    if_type integer DEFAULT 6,
    if_speed_mbps integer DEFAULT 0,
    if_admin_status character varying(20) DEFAULT 'unknown'::character varying,
    if_oper_status character varying(20) DEFAULT 'unknown'::character varying,
    in_octets bigint DEFAULT 0,
    out_octets bigint DEFAULT 0,
    in_errors bigint DEFAULT 0,
    out_errors bigint DEFAULT 0,
    last_updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.switch_ports OWNER TO postgres;

--
-- Name: switch_ports_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.switch_ports_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.switch_ports_id_seq OWNER TO postgres;

--
-- Name: switch_ports_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.switch_ports_id_seq OWNED BY public.switch_ports.id;


--
-- Name: switches; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.switches (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    ip_address character varying(45) NOT NULL,
    location character varying(255),
    group_name character varying(100),
    model character varying(255),
    os_version character varying(255),
    snmp_community character varying(255) DEFAULT 'public'::character varying NOT NULL,
    snmp_version character varying(10) DEFAULT 'v2c'::character varying NOT NULL,
    snmp_port integer DEFAULT 161,
    status character varying(50) DEFAULT 'unknown'::character varying,
    uptime_seconds bigint,
    sys_name character varying(255),
    sys_descr text,
    total_ports integer DEFAULT 0,
    active_ports integer DEFAULT 0,
    polling_enabled boolean DEFAULT true,
    last_polled_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.switches OWNER TO postgres;

--
-- Name: switches_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.switches_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.switches_id_seq OWNER TO postgres;

--
-- Name: switches_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.switches_id_seq OWNED BY public.switches.id;


--
-- Name: task_comments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.task_comments (
    id integer NOT NULL,
    task_id integer NOT NULL,
    user_id integer,
    comment text NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.task_comments OWNER TO postgres;

--
-- Name: task_comments_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.task_comments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.task_comments_id_seq OWNER TO postgres;

--
-- Name: task_comments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.task_comments_id_seq OWNED BY public.task_comments.id;


--
-- Name: tasks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tasks (
    id integer NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    status character varying(50) DEFAULT 'todo'::character varying,
    priority character varying(20) DEFAULT 'medium'::character varying,
    "position" integer DEFAULT 0,
    assigned_to integer,
    created_by integer,
    due_date date,
    related_type character varying(50),
    related_id integer,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT tasks_priority_check CHECK (((priority)::text = ANY (ARRAY[('low'::character varying)::text, ('medium'::character varying)::text, ('high'::character varying)::text, ('urgent'::character varying)::text]))),
    CONSTRAINT tasks_status_check CHECK (((status)::text = ANY (ARRAY[('todo'::character varying)::text, ('in_progress'::character varying)::text, ('review'::character varying)::text, ('done'::character varying)::text])))
);


ALTER TABLE public.tasks OWNER TO postgres;

--
-- Name: tasks_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.tasks_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.tasks_id_seq OWNER TO postgres;

--
-- Name: tasks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.tasks_id_seq OWNED BY public.tasks.id;


--
-- Name: ticket_comments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ticket_comments (
    id integer NOT NULL,
    ticket_id integer,
    user_id integer,
    user_name character varying(255),
    comment text NOT NULL,
    is_internal boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.ticket_comments OWNER TO postgres;

--
-- Name: ticket_comments_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.ticket_comments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.ticket_comments_id_seq OWNER TO postgres;

--
-- Name: ticket_comments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.ticket_comments_id_seq OWNED BY public.ticket_comments.id;


--
-- Name: tickets; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tickets (
    id integer NOT NULL,
    ticket_number character varying(20) NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    category character varying(50) DEFAULT 'general'::character varying,
    priority character varying(20) DEFAULT 'medium'::character varying,
    status character varying(20) DEFAULT 'new'::character varying,
    requester_id integer,
    requester_name character varying(255),
    requester_email character varying(255),
    requester_phone character varying(50),
    requester_department character varying(255),
    assigned_to integer,
    assigned_to_name character varying(255),
    device_id integer,
    resolution text,
    resolved_at timestamp without time zone,
    closed_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    sla_policy_id integer,
    response_deadline timestamp without time zone,
    resolution_deadline timestamp without time zone,
    first_response_at timestamp without time zone,
    response_breached boolean DEFAULT false,
    resolution_breached boolean DEFAULT false,
    escalated boolean DEFAULT false,
    escalated_to integer,
    escalated_at timestamp without time zone
);


ALTER TABLE public.tickets OWNER TO postgres;

--
-- Name: tickets_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.tickets_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.tickets_id_seq OWNER TO postgres;

--
-- Name: tickets_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.tickets_id_seq OWNED BY public.tickets.id;


--
-- Name: user_guides; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_guides (
    id integer NOT NULL,
    title character varying(255) NOT NULL,
    category character varying(100) NOT NULL,
    description text,
    created_by character varying(100),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.user_guides OWNER TO postgres;

--
-- Name: user_guides_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.user_guides_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.user_guides_id_seq OWNER TO postgres;

--
-- Name: user_guides_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.user_guides_id_seq OWNED BY public.user_guides.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id integer NOT NULL,
    email character varying(255) NOT NULL,
    password character varying(255) NOT NULL,
    full_name character varying(255) NOT NULL,
    role character varying(50) DEFAULT 'admin'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    phone character varying(50),
    permissions jsonb DEFAULT '{}'::jsonb,
    avatar character varying(255),
    is_active boolean DEFAULT true,
    ad_guid character varying(255),
    is_ad_user boolean DEFAULT false,
    ad_username character varying(255),
    username character varying(100),
    force_password_change boolean DEFAULT false
);


ALTER TABLE public.users OWNER TO postgres;

--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_id_seq OWNER TO postgres;

--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: vendors; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.vendors (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    contact_person character varying(255),
    email character varying(255),
    phone character varying(100),
    address text,
    website character varying(500),
    category character varying(50) DEFAULT 'other'::character varying NOT NULL,
    contract_start date,
    contract_end date,
    contract_value numeric(12,2),
    payment_terms character varying(100),
    status character varying(20) DEFAULT 'active'::character varying NOT NULL,
    notes text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT vendor_category_check CHECK (((category)::text = ANY ((ARRAY['hardware'::character varying, 'software'::character varying, 'services'::character varying, 'networking'::character varying, 'cloud'::character varying, 'telecom'::character varying, 'other'::character varying])::text[]))),
    CONSTRAINT vendor_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'inactive'::character varying, 'suspended'::character varying])::text[])))
);


ALTER TABLE public.vendors OWNER TO postgres;

--
-- Name: vendors_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.vendors_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.vendors_id_seq OWNER TO postgres;

--
-- Name: vendors_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.vendors_id_seq OWNED BY public.vendors.id;


--
-- Name: voip_config; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.voip_config (
    id integer NOT NULL,
    pbx_type character varying(50) DEFAULT 'grandstream'::character varying,
    server_url character varying(500) DEFAULT ''::character varying NOT NULL,
    port integer DEFAULT 8089,
    username character varying(255) DEFAULT ''::character varying NOT NULL,
    password text DEFAULT ''::text NOT NULL,
    use_ssl boolean DEFAULT true,
    auto_sync_enabled boolean DEFAULT false,
    sync_interval_minutes integer DEFAULT 60,
    last_sync_at timestamp without time zone,
    last_sync_status character varying(50),
    last_sync_message text,
    last_sync_count integer DEFAULT 0,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.voip_config OWNER TO postgres;

--
-- Name: voip_config_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.voip_config_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.voip_config_id_seq OWNER TO postgres;

--
-- Name: voip_config_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.voip_config_id_seq OWNED BY public.voip_config.id;


--
-- Name: voip_extensions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.voip_extensions (
    id integer NOT NULL,
    extension character varying(20) NOT NULL,
    caller_id_name character varying(255),
    caller_id_number character varying(50),
    department character varying(255),
    email character varying(255),
    account_type character varying(50) DEFAULT 'SIP'::character varying,
    status character varying(50) DEFAULT 'active'::character varying,
    employee_id integer,
    mac_address character varying(50),
    ip_address character varying(50),
    device_model character varying(255),
    out_of_service character varying(10) DEFAULT 'no'::character varying,
    enable_ldap character varying(10),
    raw_data jsonb,
    last_synced_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    presence_status character varying(50)
);


ALTER TABLE public.voip_extensions OWNER TO postgres;

--
-- Name: voip_extensions_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.voip_extensions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.voip_extensions_id_seq OWNER TO postgres;

--
-- Name: voip_extensions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.voip_extensions_id_seq OWNED BY public.voip_extensions.id;


--
-- Name: voip_sync_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.voip_sync_logs (
    id integer NOT NULL,
    sync_type character varying(50) DEFAULT 'extensions'::character varying,
    total_found integer DEFAULT 0,
    new_count integer DEFAULT 0,
    updated_count integer DEFAULT 0,
    error_count integer DEFAULT 0,
    status character varying(50),
    message text,
    details jsonb,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.voip_sync_logs OWNER TO postgres;

--
-- Name: voip_sync_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.voip_sync_logs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.voip_sync_logs_id_seq OWNER TO postgres;

--
-- Name: voip_sync_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.voip_sync_logs_id_seq OWNED BY public.voip_sync_logs.id;


--
-- Name: zk_devices; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.zk_devices (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    ip_address character varying(50) NOT NULL,
    port integer DEFAULT 4370,
    is_active boolean DEFAULT true,
    last_sync_at timestamp without time zone,
    last_sync_status character varying(50),
    total_users integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.zk_devices OWNER TO postgres;

--
-- Name: zk_devices_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.zk_devices_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.zk_devices_id_seq OWNER TO postgres;

--
-- Name: zk_devices_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.zk_devices_id_seq OWNED BY public.zk_devices.id;


--
-- Name: zk_employee_map; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.zk_employee_map (
    id integer NOT NULL,
    zk_user_id character varying(50) NOT NULL,
    zk_user_name character varying(255),
    employee_id integer,
    device_id integer,
    is_mapped boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.zk_employee_map OWNER TO postgres;

--
-- Name: zk_employee_map_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.zk_employee_map_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.zk_employee_map_id_seq OWNER TO postgres;

--
-- Name: zk_employee_map_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.zk_employee_map_id_seq OWNED BY public.zk_employee_map.id;


--
-- Name: accessories id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.accessories ALTER COLUMN id SET DEFAULT nextval('public.accessories_id_seq'::regclass);


--
-- Name: accessory_assignments id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.accessory_assignments ALTER COLUMN id SET DEFAULT nextval('public.accessory_assignments_id_seq'::regclass);


--
-- Name: accessory_stock_movements id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.accessory_stock_movements ALTER COLUMN id SET DEFAULT nextval('public.accessory_stock_movements_id_seq'::regclass);


--
-- Name: activity_logs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.activity_logs ALTER COLUMN id SET DEFAULT nextval('public.activity_logs_id_seq'::regclass);


--
-- Name: ad_alert_settings id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_alert_settings ALTER COLUMN id SET DEFAULT nextval('public.ad_alert_settings_id_seq'::regclass);


--
-- Name: ad_computer_errors id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_computer_errors ALTER COLUMN id SET DEFAULT nextval('public.ad_computer_errors_id_seq'::regclass);


--
-- Name: ad_computers id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_computers ALTER COLUMN id SET DEFAULT nextval('public.ad_computers_id_seq'::regclass);


--
-- Name: ad_computers_cache id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_computers_cache ALTER COLUMN id SET DEFAULT nextval('public.ad_computers_cache_id_seq'::regclass);


--
-- Name: ad_config id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_config ALTER COLUMN id SET DEFAULT nextval('public.ad_config_id_seq'::regclass);


--
-- Name: ad_groups_ous id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_groups_ous ALTER COLUMN id SET DEFAULT nextval('public.ad_groups_ous_id_seq'::regclass);


--
-- Name: ad_sync_logs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_sync_logs ALTER COLUMN id SET DEFAULT nextval('public.ad_sync_logs_id_seq'::regclass);


--
-- Name: ad_users id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_users ALTER COLUMN id SET DEFAULT nextval('public.ad_users_id_seq'::regclass);


--
-- Name: agent_keys id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.agent_keys ALTER COLUMN id SET DEFAULT nextval('public.agent_keys_id_seq'::regclass);


--
-- Name: assignment_accessories id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.assignment_accessories ALTER COLUMN id SET DEFAULT nextval('public.assignment_accessories_id_seq'::regclass);


--
-- Name: attendance_records id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.attendance_records ALTER COLUMN id SET DEFAULT nextval('public.attendance_records_id_seq'::regclass);


--
-- Name: categories id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categories ALTER COLUMN id SET DEFAULT nextval('public.categories_id_seq'::regclass);


--
-- Name: departments id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.departments ALTER COLUMN id SET DEFAULT nextval('public.departments_id_seq'::regclass);


--
-- Name: dept_print_budgets id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dept_print_budgets ALTER COLUMN id SET DEFAULT nextval('public.dept_print_budgets_id_seq'::regclass);


--
-- Name: device_assignments id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.device_assignments ALTER COLUMN id SET DEFAULT nextval('public.device_assignments_id_seq'::regclass);


--
-- Name: device_types id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.device_types ALTER COLUMN id SET DEFAULT nextval('public.device_types_id_seq'::regclass);


--
-- Name: devices id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.devices ALTER COLUMN id SET DEFAULT nextval('public.devices_id_seq'::regclass);


--
-- Name: email_accounts id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.email_accounts ALTER COLUMN id SET DEFAULT nextval('public.email_accounts_id_seq'::regclass);


--
-- Name: email_broadcasts id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.email_broadcasts ALTER COLUMN id SET DEFAULT nextval('public.email_broadcasts_id_seq'::regclass);


--
-- Name: employees id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.employees ALTER COLUMN id SET DEFAULT nextval('public.employees_id_seq'::regclass);


--
-- Name: guide_steps id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.guide_steps ALTER COLUMN id SET DEFAULT nextval('public.guide_steps_id_seq'::regclass);


--
-- Name: hosting_config id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hosting_config ALTER COLUMN id SET DEFAULT nextval('public.hosting_config_id_seq'::regclass);


--
-- Name: hosting_sync_logs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hosting_sync_logs ALTER COLUMN id SET DEFAULT nextval('public.hosting_sync_logs_id_seq'::regclass);


--
-- Name: it_access_logs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.it_access_logs ALTER COLUMN id SET DEFAULT nextval('public.it_access_logs_id_seq'::regclass);


--
-- Name: license_assignments id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.license_assignments ALTER COLUMN id SET DEFAULT nextval('public.license_assignments_id_seq'::regclass);


--
-- Name: licenses id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.licenses ALTER COLUMN id SET DEFAULT nextval('public.licenses_id_seq'::regclass);


--
-- Name: maintenance_records id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.maintenance_records ALTER COLUMN id SET DEFAULT nextval('public.maintenance_records_id_seq'::regclass);


--
-- Name: maintenance_schedules id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.maintenance_schedules ALTER COLUMN id SET DEFAULT nextval('public.maintenance_schedules_id_seq'::regclass);


--
-- Name: maintenance_types id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.maintenance_types ALTER COLUMN id SET DEFAULT nextval('public.maintenance_types_id_seq'::regclass);


--
-- Name: network_ips id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.network_ips ALTER COLUMN id SET DEFAULT nextval('public.network_ips_id_seq'::regclass);


--
-- Name: notification_preferences id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notification_preferences ALTER COLUMN id SET DEFAULT nextval('public.notification_preferences_id_seq'::regclass);


--
-- Name: notifications id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications ALTER COLUMN id SET DEFAULT nextval('public.notifications_id_seq'::regclass);


--
-- Name: offboarding_checklists id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.offboarding_checklists ALTER COLUMN id SET DEFAULT nextval('public.offboarding_checklists_id_seq'::regclass);


--
-- Name: offboarding_items id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.offboarding_items ALTER COLUMN id SET DEFAULT nextval('public.offboarding_items_id_seq'::regclass);


--
-- Name: omada_aps id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.omada_aps ALTER COLUMN id SET DEFAULT nextval('public.omada_aps_id_seq'::regclass);


--
-- Name: omada_client_history id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.omada_client_history ALTER COLUMN id SET DEFAULT nextval('public.omada_client_history_id_seq'::regclass);


--
-- Name: omada_clients id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.omada_clients ALTER COLUMN id SET DEFAULT nextval('public.omada_clients_id_seq'::regclass);


--
-- Name: omada_config id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.omada_config ALTER COLUMN id SET DEFAULT nextval('public.omada_config_id_seq'::regclass);


--
-- Name: onboarding_requests id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.onboarding_requests ALTER COLUMN id SET DEFAULT nextval('public.onboarding_requests_id_seq'::regclass);


--
-- Name: onboarding_settings id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.onboarding_settings ALTER COLUMN id SET DEFAULT nextval('public.onboarding_settings_id_seq'::regclass);


--
-- Name: onboarding_templates id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.onboarding_templates ALTER COLUMN id SET DEFAULT nextval('public.onboarding_templates_id_seq'::regclass);


--
-- Name: password_vault id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.password_vault ALTER COLUMN id SET DEFAULT nextval('public.password_vault_id_seq'::regclass);


--
-- Name: print_policies id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.print_policies ALTER COLUMN id SET DEFAULT nextval('public.print_policies_id_seq'::regclass);


--
-- Name: print_quotas id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.print_quotas ALTER COLUMN id SET DEFAULT nextval('public.print_quotas_id_seq'::regclass);


--
-- Name: printer_cost_settings id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_cost_settings ALTER COLUMN id SET DEFAULT nextval('public.printer_cost_settings_id_seq'::regclass);


--
-- Name: printer_live_status id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_live_status ALTER COLUMN id SET DEFAULT nextval('public.printer_live_status_id_seq'::regclass);


--
-- Name: printer_maintenance_log id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_maintenance_log ALTER COLUMN id SET DEFAULT nextval('public.printer_maintenance_log_id_seq'::regclass);


--
-- Name: printer_maintenance_schedule id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_maintenance_schedule ALTER COLUMN id SET DEFAULT nextval('public.printer_maintenance_schedule_id_seq'::regclass);


--
-- Name: printer_print_jobs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_print_jobs ALTER COLUMN id SET DEFAULT nextval('public.printer_print_jobs_id_seq'::regclass);


--
-- Name: printer_snmp_config id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_snmp_config ALTER COLUMN id SET DEFAULT nextval('public.printer_snmp_config_id_seq'::regclass);


--
-- Name: printer_status_history id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_status_history ALTER COLUMN id SET DEFAULT nextval('public.printer_status_history_id_seq'::regclass);


--
-- Name: printer_supplies id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_supplies ALTER COLUMN id SET DEFAULT nextval('public.printer_supplies_id_seq'::regclass);


--
-- Name: printers id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printers ALTER COLUMN id SET DEFAULT nextval('public.printers_id_seq'::regclass);


--
-- Name: products id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products ALTER COLUMN id SET DEFAULT nextval('public.products_id_seq'::regclass);


--
-- Name: proxmox_alerts id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proxmox_alerts ALTER COLUMN id SET DEFAULT nextval('public.proxmox_alerts_id_seq'::regclass);


--
-- Name: proxmox_config id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proxmox_config ALTER COLUMN id SET DEFAULT nextval('public.proxmox_config_id_seq'::regclass);


--
-- Name: proxmox_snapshots id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proxmox_snapshots ALTER COLUMN id SET DEFAULT nextval('public.proxmox_snapshots_id_seq'::regclass);


--
-- Name: proxmox_thresholds id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proxmox_thresholds ALTER COLUMN id SET DEFAULT nextval('public.proxmox_thresholds_id_seq'::regclass);


--
-- Name: security_settings id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.security_settings ALTER COLUMN id SET DEFAULT nextval('public.security_settings_id_seq'::regclass);


--
-- Name: server_health_alerts id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.server_health_alerts ALTER COLUMN id SET DEFAULT nextval('public.server_health_alerts_id_seq'::regclass);


--
-- Name: server_health_snapshots id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.server_health_snapshots ALTER COLUMN id SET DEFAULT nextval('public.server_health_snapshots_id_seq'::regclass);


--
-- Name: server_remote_access_logs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.server_remote_access_logs ALTER COLUMN id SET DEFAULT nextval('public.server_remote_access_logs_id_seq'::regclass);


--
-- Name: servers id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.servers ALTER COLUMN id SET DEFAULT nextval('public.servers_id_seq'::regclass);


--
-- Name: sla_breaches id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sla_breaches ALTER COLUMN id SET DEFAULT nextval('public.sla_breaches_id_seq'::regclass);


--
-- Name: sla_policies id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sla_policies ALTER COLUMN id SET DEFAULT nextval('public.sla_policies_id_seq'::regclass);


--
-- Name: stock_movements id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_movements ALTER COLUMN id SET DEFAULT nextval('public.stock_movements_id_seq'::regclass);


--
-- Name: subscriptions id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subscriptions ALTER COLUMN id SET DEFAULT nextval('public.subscriptions_id_seq'::regclass);


--
-- Name: switch_alerts id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.switch_alerts ALTER COLUMN id SET DEFAULT nextval('public.switch_alerts_id_seq'::regclass);


--
-- Name: switch_port_history id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.switch_port_history ALTER COLUMN id SET DEFAULT nextval('public.switch_port_history_id_seq'::regclass);


--
-- Name: switch_ports id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.switch_ports ALTER COLUMN id SET DEFAULT nextval('public.switch_ports_id_seq'::regclass);


--
-- Name: switches id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.switches ALTER COLUMN id SET DEFAULT nextval('public.switches_id_seq'::regclass);


--
-- Name: task_comments id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.task_comments ALTER COLUMN id SET DEFAULT nextval('public.task_comments_id_seq'::regclass);


--
-- Name: tasks id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tasks ALTER COLUMN id SET DEFAULT nextval('public.tasks_id_seq'::regclass);


--
-- Name: ticket_comments id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ticket_comments ALTER COLUMN id SET DEFAULT nextval('public.ticket_comments_id_seq'::regclass);


--
-- Name: tickets id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tickets ALTER COLUMN id SET DEFAULT nextval('public.tickets_id_seq'::regclass);


--
-- Name: user_guides id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_guides ALTER COLUMN id SET DEFAULT nextval('public.user_guides_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Name: vendors id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vendors ALTER COLUMN id SET DEFAULT nextval('public.vendors_id_seq'::regclass);


--
-- Name: voip_config id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.voip_config ALTER COLUMN id SET DEFAULT nextval('public.voip_config_id_seq'::regclass);


--
-- Name: voip_extensions id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.voip_extensions ALTER COLUMN id SET DEFAULT nextval('public.voip_extensions_id_seq'::regclass);


--
-- Name: voip_sync_logs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.voip_sync_logs ALTER COLUMN id SET DEFAULT nextval('public.voip_sync_logs_id_seq'::regclass);


--
-- Name: zk_devices id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.zk_devices ALTER COLUMN id SET DEFAULT nextval('public.zk_devices_id_seq'::regclass);


--
-- Name: zk_employee_map id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.zk_employee_map ALTER COLUMN id SET DEFAULT nextval('public.zk_employee_map_id_seq'::regclass);


--
-- Name: accessories accessories_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.accessories
    ADD CONSTRAINT accessories_pkey PRIMARY KEY (id);


--
-- Name: accessory_assignments accessory_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.accessory_assignments
    ADD CONSTRAINT accessory_assignments_pkey PRIMARY KEY (id);


--
-- Name: accessory_stock_movements accessory_stock_movements_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.accessory_stock_movements
    ADD CONSTRAINT accessory_stock_movements_pkey PRIMARY KEY (id);


--
-- Name: activity_logs activity_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.activity_logs
    ADD CONSTRAINT activity_logs_pkey PRIMARY KEY (id);


--
-- Name: ad_alert_settings ad_alert_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_alert_settings
    ADD CONSTRAINT ad_alert_settings_pkey PRIMARY KEY (id);


--
-- Name: ad_computer_errors ad_computer_errors_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_computer_errors
    ADD CONSTRAINT ad_computer_errors_pkey PRIMARY KEY (id);


--
-- Name: ad_computers_cache ad_computers_cache_computer_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_computers_cache
    ADD CONSTRAINT ad_computers_cache_computer_name_key UNIQUE (computer_name);


--
-- Name: ad_computers_cache ad_computers_cache_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_computers_cache
    ADD CONSTRAINT ad_computers_cache_pkey PRIMARY KEY (id);


--
-- Name: ad_computers ad_computers_computer_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_computers
    ADD CONSTRAINT ad_computers_computer_name_key UNIQUE (computer_name);


--
-- Name: ad_computers ad_computers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_computers
    ADD CONSTRAINT ad_computers_pkey PRIMARY KEY (id);


--
-- Name: ad_config ad_config_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_config
    ADD CONSTRAINT ad_config_pkey PRIMARY KEY (id);


--
-- Name: ad_groups_ous ad_groups_ous_distinguished_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_groups_ous
    ADD CONSTRAINT ad_groups_ous_distinguished_name_key UNIQUE (distinguished_name);


--
-- Name: ad_groups_ous ad_groups_ous_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_groups_ous
    ADD CONSTRAINT ad_groups_ous_pkey PRIMARY KEY (id);


--
-- Name: ad_sync_logs ad_sync_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_sync_logs
    ADD CONSTRAINT ad_sync_logs_pkey PRIMARY KEY (id);


--
-- Name: ad_users ad_users_ad_guid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_users
    ADD CONSTRAINT ad_users_ad_guid_key UNIQUE (ad_guid);


--
-- Name: ad_users ad_users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_users
    ADD CONSTRAINT ad_users_pkey PRIMARY KEY (id);


--
-- Name: agent_keys agent_keys_key_hash_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.agent_keys
    ADD CONSTRAINT agent_keys_key_hash_key UNIQUE (key_hash);


--
-- Name: agent_keys agent_keys_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.agent_keys
    ADD CONSTRAINT agent_keys_pkey PRIMARY KEY (id);


--
-- Name: assignment_accessories assignment_accessories_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.assignment_accessories
    ADD CONSTRAINT assignment_accessories_pkey PRIMARY KEY (id);


--
-- Name: attendance_records attendance_records_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.attendance_records
    ADD CONSTRAINT attendance_records_pkey PRIMARY KEY (id);


--
-- Name: attendance_records attendance_records_zk_user_id_timestamp_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.attendance_records
    ADD CONSTRAINT attendance_records_zk_user_id_timestamp_key UNIQUE (zk_user_id, "timestamp");


--
-- Name: categories categories_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (id);


--
-- Name: departments departments_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_code_key UNIQUE (code);


--
-- Name: departments departments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_pkey PRIMARY KEY (id);


--
-- Name: dept_print_budgets dept_print_budgets_department_id_period_month_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dept_print_budgets
    ADD CONSTRAINT dept_print_budgets_department_id_period_month_key UNIQUE (department_id, period_month);


--
-- Name: dept_print_budgets dept_print_budgets_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dept_print_budgets
    ADD CONSTRAINT dept_print_budgets_pkey PRIMARY KEY (id);


--
-- Name: device_assignments device_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.device_assignments
    ADD CONSTRAINT device_assignments_pkey PRIMARY KEY (id);


--
-- Name: device_types device_types_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.device_types
    ADD CONSTRAINT device_types_name_key UNIQUE (name);


--
-- Name: device_types device_types_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.device_types
    ADD CONSTRAINT device_types_pkey PRIMARY KEY (id);


--
-- Name: devices devices_asset_tag_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.devices
    ADD CONSTRAINT devices_asset_tag_key UNIQUE (asset_tag);


--
-- Name: devices devices_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.devices
    ADD CONSTRAINT devices_pkey PRIMARY KEY (id);


--
-- Name: email_accounts email_accounts_email_address_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.email_accounts
    ADD CONSTRAINT email_accounts_email_address_key UNIQUE (email_address);


--
-- Name: email_accounts email_accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.email_accounts
    ADD CONSTRAINT email_accounts_pkey PRIMARY KEY (id);


--
-- Name: email_broadcasts email_broadcasts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.email_broadcasts
    ADD CONSTRAINT email_broadcasts_pkey PRIMARY KEY (id);


--
-- Name: employees employees_employee_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_employee_code_key UNIQUE (employee_code);


--
-- Name: employees employees_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_pkey PRIMARY KEY (id);


--
-- Name: guide_steps guide_steps_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.guide_steps
    ADD CONSTRAINT guide_steps_pkey PRIMARY KEY (id);


--
-- Name: hosting_config hosting_config_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hosting_config
    ADD CONSTRAINT hosting_config_pkey PRIMARY KEY (id);


--
-- Name: hosting_sync_logs hosting_sync_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hosting_sync_logs
    ADD CONSTRAINT hosting_sync_logs_pkey PRIMARY KEY (id);


--
-- Name: it_access_logs it_access_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.it_access_logs
    ADD CONSTRAINT it_access_logs_pkey PRIMARY KEY (id);


--
-- Name: license_assignments license_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.license_assignments
    ADD CONSTRAINT license_assignments_pkey PRIMARY KEY (id);


--
-- Name: licenses licenses_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.licenses
    ADD CONSTRAINT licenses_pkey PRIMARY KEY (id);


--
-- Name: maintenance_records maintenance_records_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.maintenance_records
    ADD CONSTRAINT maintenance_records_pkey PRIMARY KEY (id);


--
-- Name: maintenance_schedules maintenance_schedules_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.maintenance_schedules
    ADD CONSTRAINT maintenance_schedules_pkey PRIMARY KEY (id);


--
-- Name: maintenance_types maintenance_types_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.maintenance_types
    ADD CONSTRAINT maintenance_types_pkey PRIMARY KEY (id);


--
-- Name: network_ips network_ips_ip_address_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.network_ips
    ADD CONSTRAINT network_ips_ip_address_key UNIQUE (ip_address);


--
-- Name: network_ips network_ips_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.network_ips
    ADD CONSTRAINT network_ips_pkey PRIMARY KEY (id);


--
-- Name: notification_preferences notification_preferences_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT notification_preferences_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: offboarding_checklists offboarding_checklists_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.offboarding_checklists
    ADD CONSTRAINT offboarding_checklists_pkey PRIMARY KEY (id);


--
-- Name: offboarding_items offboarding_items_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.offboarding_items
    ADD CONSTRAINT offboarding_items_pkey PRIMARY KEY (id);


--
-- Name: omada_aps omada_aps_mac_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.omada_aps
    ADD CONSTRAINT omada_aps_mac_key UNIQUE (mac);


--
-- Name: omada_aps omada_aps_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.omada_aps
    ADD CONSTRAINT omada_aps_pkey PRIMARY KEY (id);


--
-- Name: omada_client_history omada_client_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.omada_client_history
    ADD CONSTRAINT omada_client_history_pkey PRIMARY KEY (id);


--
-- Name: omada_clients omada_clients_mac_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.omada_clients
    ADD CONSTRAINT omada_clients_mac_key UNIQUE (mac);


--
-- Name: omada_clients omada_clients_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.omada_clients
    ADD CONSTRAINT omada_clients_pkey PRIMARY KEY (id);


--
-- Name: omada_config omada_config_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.omada_config
    ADD CONSTRAINT omada_config_pkey PRIMARY KEY (id);


--
-- Name: onboarding_requests onboarding_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.onboarding_requests
    ADD CONSTRAINT onboarding_requests_pkey PRIMARY KEY (id);


--
-- Name: onboarding_settings onboarding_settings_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.onboarding_settings
    ADD CONSTRAINT onboarding_settings_key_key UNIQUE (key);


--
-- Name: onboarding_settings onboarding_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.onboarding_settings
    ADD CONSTRAINT onboarding_settings_pkey PRIMARY KEY (id);


--
-- Name: onboarding_templates onboarding_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.onboarding_templates
    ADD CONSTRAINT onboarding_templates_pkey PRIMARY KEY (id);


--
-- Name: password_vault password_vault_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.password_vault
    ADD CONSTRAINT password_vault_pkey PRIMARY KEY (id);


--
-- Name: print_policies print_policies_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.print_policies
    ADD CONSTRAINT print_policies_pkey PRIMARY KEY (id);


--
-- Name: print_quotas print_quotas_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.print_quotas
    ADD CONSTRAINT print_quotas_pkey PRIMARY KEY (id);


--
-- Name: printer_cost_settings printer_cost_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_cost_settings
    ADD CONSTRAINT printer_cost_settings_pkey PRIMARY KEY (id);


--
-- Name: printer_cost_settings printer_cost_settings_printer_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_cost_settings
    ADD CONSTRAINT printer_cost_settings_printer_id_key UNIQUE (printer_id);


--
-- Name: printer_live_status printer_live_status_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_live_status
    ADD CONSTRAINT printer_live_status_pkey PRIMARY KEY (id);


--
-- Name: printer_live_status printer_live_status_printer_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_live_status
    ADD CONSTRAINT printer_live_status_printer_id_key UNIQUE (printer_id);


--
-- Name: printer_maintenance_log printer_maintenance_log_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_maintenance_log
    ADD CONSTRAINT printer_maintenance_log_pkey PRIMARY KEY (id);


--
-- Name: printer_maintenance_schedule printer_maintenance_schedule_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_maintenance_schedule
    ADD CONSTRAINT printer_maintenance_schedule_pkey PRIMARY KEY (id);


--
-- Name: printer_print_jobs printer_print_jobs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_print_jobs
    ADD CONSTRAINT printer_print_jobs_pkey PRIMARY KEY (id);


--
-- Name: printer_snmp_config printer_snmp_config_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_snmp_config
    ADD CONSTRAINT printer_snmp_config_pkey PRIMARY KEY (id);


--
-- Name: printer_snmp_config printer_snmp_config_printer_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_snmp_config
    ADD CONSTRAINT printer_snmp_config_printer_id_key UNIQUE (printer_id);


--
-- Name: printer_status_history printer_status_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_status_history
    ADD CONSTRAINT printer_status_history_pkey PRIMARY KEY (id);


--
-- Name: printer_supplies printer_supplies_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_supplies
    ADD CONSTRAINT printer_supplies_pkey PRIMARY KEY (id);


--
-- Name: printers printers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printers
    ADD CONSTRAINT printers_pkey PRIMARY KEY (id);


--
-- Name: products products_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_code_key UNIQUE (code);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: proxmox_alerts proxmox_alerts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proxmox_alerts
    ADD CONSTRAINT proxmox_alerts_pkey PRIMARY KEY (id);


--
-- Name: proxmox_config proxmox_config_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proxmox_config
    ADD CONSTRAINT proxmox_config_pkey PRIMARY KEY (id);


--
-- Name: proxmox_snapshots proxmox_snapshots_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proxmox_snapshots
    ADD CONSTRAINT proxmox_snapshots_pkey PRIMARY KEY (id);


--
-- Name: proxmox_thresholds proxmox_thresholds_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proxmox_thresholds
    ADD CONSTRAINT proxmox_thresholds_pkey PRIMARY KEY (id);


--
-- Name: security_settings security_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.security_settings
    ADD CONSTRAINT security_settings_pkey PRIMARY KEY (id);


--
-- Name: server_health_alerts server_health_alerts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.server_health_alerts
    ADD CONSTRAINT server_health_alerts_pkey PRIMARY KEY (id);


--
-- Name: server_health_snapshots server_health_snapshots_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.server_health_snapshots
    ADD CONSTRAINT server_health_snapshots_pkey PRIMARY KEY (id);


--
-- Name: server_remote_access_logs server_remote_access_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.server_remote_access_logs
    ADD CONSTRAINT server_remote_access_logs_pkey PRIMARY KEY (id);


--
-- Name: servers servers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.servers
    ADD CONSTRAINT servers_pkey PRIMARY KEY (id);


--
-- Name: sla_breaches sla_breaches_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sla_breaches
    ADD CONSTRAINT sla_breaches_pkey PRIMARY KEY (id);


--
-- Name: sla_policies sla_policies_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sla_policies
    ADD CONSTRAINT sla_policies_pkey PRIMARY KEY (id);


--
-- Name: stock_movements stock_movements_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_movements
    ADD CONSTRAINT stock_movements_pkey PRIMARY KEY (id);


--
-- Name: subscriptions subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_pkey PRIMARY KEY (id);


--
-- Name: switch_alerts switch_alerts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.switch_alerts
    ADD CONSTRAINT switch_alerts_pkey PRIMARY KEY (id);


--
-- Name: switch_port_history switch_port_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.switch_port_history
    ADD CONSTRAINT switch_port_history_pkey PRIMARY KEY (id);


--
-- Name: switch_ports switch_ports_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.switch_ports
    ADD CONSTRAINT switch_ports_pkey PRIMARY KEY (id);


--
-- Name: switch_ports switch_ports_switch_id_if_index_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.switch_ports
    ADD CONSTRAINT switch_ports_switch_id_if_index_key UNIQUE (switch_id, if_index);


--
-- Name: switches switches_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.switches
    ADD CONSTRAINT switches_pkey PRIMARY KEY (id);


--
-- Name: switches switches_ip_address_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.switches
    ADD CONSTRAINT switches_ip_address_key UNIQUE (ip_address);


--
-- Name: task_comments task_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.task_comments
    ADD CONSTRAINT task_comments_pkey PRIMARY KEY (id);


--
-- Name: tasks tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_pkey PRIMARY KEY (id);


--
-- Name: ticket_comments ticket_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ticket_comments
    ADD CONSTRAINT ticket_comments_pkey PRIMARY KEY (id);


--
-- Name: tickets tickets_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_pkey PRIMARY KEY (id);


--
-- Name: tickets tickets_ticket_number_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_ticket_number_key UNIQUE (ticket_number);


--
-- Name: sla_policies unique_priority_policy; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sla_policies
    ADD CONSTRAINT unique_priority_policy UNIQUE (priority);


--
-- Name: user_guides user_guides_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_guides
    ADD CONSTRAINT user_guides_pkey PRIMARY KEY (id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: vendors vendors_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vendors
    ADD CONSTRAINT vendors_pkey PRIMARY KEY (id);


--
-- Name: voip_config voip_config_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.voip_config
    ADD CONSTRAINT voip_config_pkey PRIMARY KEY (id);


--
-- Name: voip_extensions voip_extensions_extension_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.voip_extensions
    ADD CONSTRAINT voip_extensions_extension_key UNIQUE (extension);


--
-- Name: voip_extensions voip_extensions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.voip_extensions
    ADD CONSTRAINT voip_extensions_pkey PRIMARY KEY (id);


--
-- Name: voip_sync_logs voip_sync_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.voip_sync_logs
    ADD CONSTRAINT voip_sync_logs_pkey PRIMARY KEY (id);


--
-- Name: zk_devices zk_devices_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.zk_devices
    ADD CONSTRAINT zk_devices_pkey PRIMARY KEY (id);


--
-- Name: zk_employee_map zk_employee_map_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.zk_employee_map
    ADD CONSTRAINT zk_employee_map_pkey PRIMARY KEY (id);


--
-- Name: zk_employee_map zk_employee_map_zk_user_id_device_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.zk_employee_map
    ADD CONSTRAINT zk_employee_map_zk_user_id_device_id_key UNIQUE (zk_user_id, device_id);


--
-- Name: idx_activity_logs_created_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_activity_logs_created_at ON public.activity_logs USING btree (created_at DESC);


--
-- Name: idx_activity_logs_entity; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_activity_logs_entity ON public.activity_logs USING btree (entity_type, entity_id);


--
-- Name: idx_activity_logs_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_activity_logs_user ON public.activity_logs USING btree (user_id);


--
-- Name: idx_ad_computers_employee; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ad_computers_employee ON public.ad_computers USING btree (assigned_employee_id) WHERE (assigned_employee_id IS NOT NULL);


--
-- Name: idx_ad_errors_computer; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ad_errors_computer ON public.ad_computer_errors USING btree (computer_name);


--
-- Name: idx_ad_errors_created; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ad_errors_created ON public.ad_computer_errors USING btree (created_at DESC);


--
-- Name: idx_ad_errors_resolved; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ad_errors_resolved ON public.ad_computer_errors USING btree (is_resolved);


--
-- Name: idx_ad_users_sam_unique; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX idx_ad_users_sam_unique ON public.ad_users USING btree (sam_account_name);


--
-- Name: idx_assignments_current; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_assignments_current ON public.device_assignments USING btree (is_current);


--
-- Name: idx_assignments_device; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_assignments_device ON public.device_assignments USING btree (device_id);


--
-- Name: idx_assignments_device_current; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_assignments_device_current ON public.device_assignments USING btree (device_id, is_current);


--
-- Name: idx_assignments_employee; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_assignments_employee ON public.device_assignments USING btree (employee_id);


--
-- Name: idx_assignments_employee_current; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_assignments_employee_current ON public.device_assignments USING btree (employee_id, is_current);


--
-- Name: idx_attendance_employee; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_attendance_employee ON public.attendance_records USING btree (employee_id);


--
-- Name: idx_attendance_timestamp; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_attendance_timestamp ON public.attendance_records USING btree ("timestamp");


--
-- Name: idx_attendance_zk_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_attendance_zk_user ON public.attendance_records USING btree (zk_user_id);


--
-- Name: idx_dept_budgets_dept; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dept_budgets_dept ON public.dept_print_budgets USING btree (department_id);


--
-- Name: idx_dept_budgets_month; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_dept_budgets_month ON public.dept_print_budgets USING btree (period_month);


--
-- Name: idx_devices_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_devices_active ON public.devices USING btree (is_active);


--
-- Name: idx_devices_created; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_devices_created ON public.devices USING btree (created_at);


--
-- Name: idx_devices_serial; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_devices_serial ON public.devices USING btree (serial_number);


--
-- Name: idx_devices_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_devices_status ON public.devices USING btree (status);


--
-- Name: idx_devices_type; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_devices_type ON public.devices USING btree (device_type_id);


--
-- Name: idx_devices_warranty; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_devices_warranty ON public.devices USING btree (warranty_end) WHERE (warranty_end IS NOT NULL);


--
-- Name: idx_email_accounts_domain; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_email_accounts_domain ON public.email_accounts USING btree (domain);


--
-- Name: idx_email_accounts_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_email_accounts_status ON public.email_accounts USING btree (status);


--
-- Name: idx_employees_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_employees_active ON public.employees USING btree (is_active);


--
-- Name: idx_employees_created; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_employees_created ON public.employees USING btree (created_at);


--
-- Name: idx_employees_dept; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_employees_dept ON public.employees USING btree (department_id);


--
-- Name: idx_employees_email; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_employees_email ON public.employees USING btree (email) WHERE (email IS NOT NULL);


--
-- Name: idx_employees_name; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_employees_name ON public.employees USING btree (full_name);


--
-- Name: idx_health_alerts_server; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_health_alerts_server ON public.server_health_alerts USING btree (server_id, is_resolved, created_at DESC);


--
-- Name: idx_health_alerts_unread; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_health_alerts_unread ON public.server_health_alerts USING btree (is_read, is_resolved);


--
-- Name: idx_health_server_time; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_health_server_time ON public.server_health_snapshots USING btree (server_id, recorded_at DESC);


--
-- Name: idx_licenses_expiry; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_licenses_expiry ON public.licenses USING btree (expiry_date) WHERE (expiry_date IS NOT NULL);


--
-- Name: idx_licenses_vendor; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_licenses_vendor ON public.licenses USING btree (vendor);


--
-- Name: idx_live_status_printer; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_live_status_printer ON public.printer_live_status USING btree (printer_id);


--
-- Name: idx_maint_sched_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_maint_sched_active ON public.maintenance_schedules USING btree (is_active);


--
-- Name: idx_maint_sched_next; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_maint_sched_next ON public.maintenance_schedules USING btree (next_due);


--
-- Name: idx_maint_schedule_due; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_maint_schedule_due ON public.printer_maintenance_schedule USING btree (next_due);


--
-- Name: idx_maint_schedule_printer; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_maint_schedule_printer ON public.printer_maintenance_schedule USING btree (printer_id);


--
-- Name: idx_maintenance_created; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_maintenance_created ON public.maintenance_records USING btree (created_at);


--
-- Name: idx_maintenance_device; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_maintenance_device ON public.maintenance_records USING btree (device_id);


--
-- Name: idx_maintenance_start; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_maintenance_start ON public.maintenance_records USING btree (start_date);


--
-- Name: idx_maintenance_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_maintenance_status ON public.maintenance_records USING btree (status);


--
-- Name: idx_network_ips_ad_computer; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_network_ips_ad_computer ON public.network_ips USING btree (ad_computer_id);


--
-- Name: idx_network_ips_employee; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_network_ips_employee ON public.network_ips USING btree (employee_id);


--
-- Name: idx_network_ips_hostname; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_network_ips_hostname ON public.network_ips USING btree (hostname);


--
-- Name: idx_network_ips_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_network_ips_status ON public.network_ips USING btree (status);


--
-- Name: idx_network_ips_subnet; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_network_ips_subnet ON public.network_ips USING btree (subnet_mask);


--
-- Name: idx_notifications_is_read; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notifications_is_read ON public.notifications USING btree (is_read);


--
-- Name: idx_notifications_type; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notifications_type ON public.notifications USING btree (type);


--
-- Name: idx_offboarding_employee; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_offboarding_employee ON public.offboarding_checklists USING btree (employee_id);


--
-- Name: idx_offboarding_items_checklist; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_offboarding_items_checklist ON public.offboarding_items USING btree (checklist_id);


--
-- Name: idx_omada_aps_site; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_omada_aps_site ON public.omada_aps USING btree (site_id);


--
-- Name: idx_omada_aps_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_omada_aps_status ON public.omada_aps USING btree (status);


--
-- Name: idx_omada_clients_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_omada_clients_active ON public.omada_clients USING btree (active);


--
-- Name: idx_omada_clients_ap; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_omada_clients_ap ON public.omada_clients USING btree (ap_mac);


--
-- Name: idx_omada_clients_band; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_omada_clients_band ON public.omada_clients USING btree (band);


--
-- Name: idx_omada_clients_os; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_omada_clients_os ON public.omada_clients USING btree (os);


--
-- Name: idx_omada_clients_site; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_omada_clients_site ON public.omada_clients USING btree (site_id);


--
-- Name: idx_omada_clients_wifi; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_omada_clients_wifi ON public.omada_clients USING btree (wifi_mode);


--
-- Name: idx_omada_history_ap; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_omada_history_ap ON public.omada_client_history USING btree (ap_mac);


--
-- Name: idx_omada_history_mac; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_omada_history_mac ON public.omada_client_history USING btree (mac);


--
-- Name: idx_omada_history_seen; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_omada_history_seen ON public.omada_client_history USING btree (seen_at);


--
-- Name: idx_onboarding_requests_employee; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_onboarding_requests_employee ON public.onboarding_requests USING btree (employee_id);


--
-- Name: idx_print_jobs_client_host; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_print_jobs_client_host ON public.printer_print_jobs USING btree (client_host);


--
-- Name: idx_print_jobs_completed; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_print_jobs_completed ON public.printer_print_jobs USING btree (completed_at);


--
-- Name: idx_print_jobs_completed_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_print_jobs_completed_at ON public.printer_print_jobs USING btree (completed_at);


--
-- Name: idx_print_jobs_printer; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_print_jobs_printer ON public.printer_print_jobs USING btree (printer_id);


--
-- Name: idx_print_jobs_printer_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_print_jobs_printer_id ON public.printer_print_jobs USING btree (printer_id);


--
-- Name: idx_print_jobs_username; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_print_jobs_username ON public.printer_print_jobs USING btree (username);


--
-- Name: idx_print_policies_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_print_policies_active ON public.print_policies USING btree (is_active);


--
-- Name: idx_print_policies_dept; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_print_policies_dept ON public.print_policies USING btree (department_id);


--
-- Name: idx_print_quotas_department; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_print_quotas_department ON public.print_quotas USING btree (department_id);


--
-- Name: idx_print_quotas_dept; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_print_quotas_dept ON public.print_quotas USING btree (department_id);


--
-- Name: idx_printer_cost_printer; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_printer_cost_printer ON public.printer_cost_settings USING btree (printer_id);


--
-- Name: idx_printer_history_printer_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_printer_history_printer_id ON public.printer_status_history USING btree (printer_id);


--
-- Name: idx_printer_history_recorded_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_printer_history_recorded_at ON public.printer_status_history USING btree (recorded_at);


--
-- Name: idx_printer_live_printer_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_printer_live_printer_id ON public.printer_live_status USING btree (printer_id);


--
-- Name: idx_printer_maint_printer; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_printer_maint_printer ON public.printer_maintenance_log USING btree (printer_id);


--
-- Name: idx_printer_maintenance_printer; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_printer_maintenance_printer ON public.printer_maintenance_log USING btree (printer_id);


--
-- Name: idx_printer_supplies_printer; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_printer_supplies_printer ON public.printer_supplies USING btree (printer_id);


--
-- Name: idx_printer_supplies_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_printer_supplies_status ON public.printer_supplies USING btree (status);


--
-- Name: idx_printers_department; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_printers_department ON public.printers USING btree (department_id);


--
-- Name: idx_printers_dept; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_printers_dept ON public.printers USING btree (department_id);


--
-- Name: idx_printers_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_printers_status ON public.printers USING btree (status);


--
-- Name: idx_products_category; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_products_category ON public.products USING btree (category_id);


--
-- Name: idx_products_low_stock; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_products_low_stock ON public.products USING btree (current_stock, min_stock_alert);


--
-- Name: idx_servers_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_servers_status ON public.servers USING btree (status);


--
-- Name: idx_snmp_config_printer; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_snmp_config_printer ON public.printer_snmp_config USING btree (printer_id);


--
-- Name: idx_status_history_printer; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_status_history_printer ON public.printer_status_history USING btree (printer_id);


--
-- Name: idx_status_history_recorded; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_status_history_recorded ON public.printer_status_history USING btree (recorded_at);


--
-- Name: idx_subscriptions_active_end; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_subscriptions_active_end ON public.subscriptions USING btree (status, end_date) WHERE ((status)::text = 'active'::text);


--
-- Name: idx_subscriptions_end; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_subscriptions_end ON public.subscriptions USING btree (end_date);


--
-- Name: idx_subscriptions_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_subscriptions_status ON public.subscriptions USING btree (status);


--
-- Name: idx_switch_alerts_switch; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_switch_alerts_switch ON public.switch_alerts USING btree (switch_id);


--
-- Name: idx_switch_alerts_unread; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_switch_alerts_unread ON public.switch_alerts USING btree (is_resolved) WHERE (is_resolved = false);


--
-- Name: idx_switch_ports_switch; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_switch_ports_switch ON public.switch_ports USING btree (switch_id);


--
-- Name: idx_switches_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_switches_status ON public.switches USING btree (status);


--
-- Name: idx_sph_polled_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_sph_polled_at ON public.switch_port_history USING btree (polled_at);


--
-- Name: idx_sph_switch_time; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_sph_switch_time ON public.switch_port_history USING btree (switch_id, polled_at);


--
-- Name: idx_tasks_assigned; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tasks_assigned ON public.tasks USING btree (assigned_to);


--
-- Name: idx_tasks_due; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tasks_due ON public.tasks USING btree (due_date) WHERE ((status)::text <> 'done'::text);


--
-- Name: idx_tasks_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tasks_status ON public.tasks USING btree (status);


--
-- Name: idx_ticket_comments_ticket; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ticket_comments_ticket ON public.ticket_comments USING btree (ticket_id);


--
-- Name: idx_tickets_assigned; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tickets_assigned ON public.tickets USING btree (assigned_to);


--
-- Name: idx_tickets_created; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tickets_created ON public.tickets USING btree (created_at);


--
-- Name: idx_tickets_priority; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tickets_priority ON public.tickets USING btree (priority);


--
-- Name: idx_tickets_requester; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tickets_requester ON public.tickets USING btree (requester_id);


--
-- Name: idx_tickets_sla_deadlines; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tickets_sla_deadlines ON public.tickets USING btree (response_deadline, resolution_deadline) WHERE ((status)::text <> ALL (ARRAY[('resolved'::character varying)::text, ('closed'::character varying)::text]));


--
-- Name: idx_tickets_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tickets_status ON public.tickets USING btree (status);


--
-- Name: idx_tickets_status_priority; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tickets_status_priority ON public.tickets USING btree (status, priority);


--
-- Name: idx_vault_category; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_vault_category ON public.password_vault USING btree (category);


--
-- Name: uq_print_jobs_printer_job_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_print_jobs_printer_job_id ON public.printer_print_jobs USING btree (printer_id, job_id) WHERE (job_id IS NOT NULL);


--
-- Name: users_username_unique; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX users_username_unique ON public.users USING btree (username) WHERE (username IS NOT NULL);


--
-- Name: accessory_assignments accessory_assignments_accessory_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.accessory_assignments
    ADD CONSTRAINT accessory_assignments_accessory_id_fkey FOREIGN KEY (accessory_id) REFERENCES public.accessories(id) ON DELETE CASCADE;


--
-- Name: accessory_assignments accessory_assignments_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.accessory_assignments
    ADD CONSTRAINT accessory_assignments_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id) ON DELETE CASCADE;


--
-- Name: accessory_stock_movements accessory_stock_movements_accessory_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.accessory_stock_movements
    ADD CONSTRAINT accessory_stock_movements_accessory_id_fkey FOREIGN KEY (accessory_id) REFERENCES public.accessories(id) ON DELETE CASCADE;


--
-- Name: activity_logs activity_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.activity_logs
    ADD CONSTRAINT activity_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: ad_computers ad_computers_assigned_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_computers
    ADD CONSTRAINT ad_computers_assigned_employee_id_fkey FOREIGN KEY (assigned_employee_id) REFERENCES public.employees(id) ON DELETE SET NULL;


--
-- Name: ad_groups_ous ad_groups_ous_local_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_groups_ous
    ADD CONSTRAINT ad_groups_ous_local_department_id_fkey FOREIGN KEY (local_department_id) REFERENCES public.departments(id) ON DELETE SET NULL;


--
-- Name: ad_users ad_users_local_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_users
    ADD CONSTRAINT ad_users_local_employee_id_fkey FOREIGN KEY (local_employee_id) REFERENCES public.employees(id) ON DELETE SET NULL;


--
-- Name: ad_users ad_users_local_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ad_users
    ADD CONSTRAINT ad_users_local_user_id_fkey FOREIGN KEY (local_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: agent_keys agent_keys_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.agent_keys
    ADD CONSTRAINT agent_keys_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: assignment_accessories assignment_accessories_accessory_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.assignment_accessories
    ADD CONSTRAINT assignment_accessories_accessory_id_fkey FOREIGN KEY (accessory_id) REFERENCES public.accessories(id) ON DELETE CASCADE;


--
-- Name: assignment_accessories assignment_accessories_assignment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.assignment_accessories
    ADD CONSTRAINT assignment_accessories_assignment_id_fkey FOREIGN KEY (assignment_id) REFERENCES public.device_assignments(id) ON DELETE CASCADE;


--
-- Name: attendance_records attendance_records_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.attendance_records
    ADD CONSTRAINT attendance_records_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.zk_devices(id);


--
-- Name: attendance_records attendance_records_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.attendance_records
    ADD CONSTRAINT attendance_records_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: dept_print_budgets dept_print_budgets_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dept_print_budgets
    ADD CONSTRAINT dept_print_budgets_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE CASCADE;


--
-- Name: device_assignments device_assignments_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.device_assignments
    ADD CONSTRAINT device_assignments_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id);


--
-- Name: device_assignments device_assignments_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.device_assignments
    ADD CONSTRAINT device_assignments_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: devices devices_device_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.devices
    ADD CONSTRAINT devices_device_type_id_fkey FOREIGN KEY (device_type_id) REFERENCES public.device_types(id);


--
-- Name: email_accounts email_accounts_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.email_accounts
    ADD CONSTRAINT email_accounts_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id) ON DELETE SET NULL;


--
-- Name: employees employees_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id);


--
-- Name: guide_steps guide_steps_guide_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.guide_steps
    ADD CONSTRAINT guide_steps_guide_id_fkey FOREIGN KEY (guide_id) REFERENCES public.user_guides(id) ON DELETE CASCADE;


--
-- Name: license_assignments license_assignments_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.license_assignments
    ADD CONSTRAINT license_assignments_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id) ON DELETE SET NULL;


--
-- Name: license_assignments license_assignments_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.license_assignments
    ADD CONSTRAINT license_assignments_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id) ON DELETE SET NULL;


--
-- Name: license_assignments license_assignments_license_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.license_assignments
    ADD CONSTRAINT license_assignments_license_id_fkey FOREIGN KEY (license_id) REFERENCES public.licenses(id) ON DELETE CASCADE;


--
-- Name: maintenance_records maintenance_records_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.maintenance_records
    ADD CONSTRAINT maintenance_records_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id);


--
-- Name: maintenance_schedules maintenance_schedules_assigned_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.maintenance_schedules
    ADD CONSTRAINT maintenance_schedules_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: maintenance_schedules maintenance_schedules_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.maintenance_schedules
    ADD CONSTRAINT maintenance_schedules_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id) ON DELETE CASCADE;


--
-- Name: network_ips network_ips_ad_computer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.network_ips
    ADD CONSTRAINT network_ips_ad_computer_id_fkey FOREIGN KEY (ad_computer_id) REFERENCES public.ad_computers_cache(id) ON DELETE SET NULL;


--
-- Name: network_ips network_ips_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.network_ips
    ADD CONSTRAINT network_ips_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE SET NULL;


--
-- Name: network_ips network_ips_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.network_ips
    ADD CONSTRAINT network_ips_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id) ON DELETE SET NULL;


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: offboarding_checklists offboarding_checklists_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.offboarding_checklists
    ADD CONSTRAINT offboarding_checklists_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- Name: offboarding_checklists offboarding_checklists_initiated_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.offboarding_checklists
    ADD CONSTRAINT offboarding_checklists_initiated_by_fkey FOREIGN KEY (initiated_by) REFERENCES public.users(id);


--
-- Name: offboarding_items offboarding_items_checklist_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.offboarding_items
    ADD CONSTRAINT offboarding_items_checklist_id_fkey FOREIGN KEY (checklist_id) REFERENCES public.offboarding_checklists(id) ON DELETE CASCADE;


--
-- Name: offboarding_items offboarding_items_completed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.offboarding_items
    ADD CONSTRAINT offboarding_items_completed_by_fkey FOREIGN KEY (completed_by) REFERENCES public.users(id);


--
-- Name: onboarding_requests onboarding_requests_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.onboarding_requests
    ADD CONSTRAINT onboarding_requests_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id) ON DELETE SET NULL;


--
-- Name: onboarding_templates onboarding_templates_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.onboarding_templates
    ADD CONSTRAINT onboarding_templates_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE SET NULL;


--
-- Name: print_policies print_policies_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.print_policies
    ADD CONSTRAINT print_policies_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE SET NULL;


--
-- Name: print_quotas print_quotas_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.print_quotas
    ADD CONSTRAINT print_quotas_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE CASCADE;


--
-- Name: printer_cost_settings printer_cost_settings_printer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_cost_settings
    ADD CONSTRAINT printer_cost_settings_printer_id_fkey FOREIGN KEY (printer_id) REFERENCES public.printers(id) ON DELETE CASCADE;


--
-- Name: printer_live_status printer_live_status_printer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_live_status
    ADD CONSTRAINT printer_live_status_printer_id_fkey FOREIGN KEY (printer_id) REFERENCES public.printers(id) ON DELETE CASCADE;


--
-- Name: printer_maintenance_log printer_maintenance_log_printer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_maintenance_log
    ADD CONSTRAINT printer_maintenance_log_printer_id_fkey FOREIGN KEY (printer_id) REFERENCES public.printers(id) ON DELETE CASCADE;


--
-- Name: printer_maintenance_schedule printer_maintenance_schedule_printer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_maintenance_schedule
    ADD CONSTRAINT printer_maintenance_schedule_printer_id_fkey FOREIGN KEY (printer_id) REFERENCES public.printers(id) ON DELETE CASCADE;


--
-- Name: printer_maintenance_schedule printer_maintenance_schedule_vendor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_maintenance_schedule
    ADD CONSTRAINT printer_maintenance_schedule_vendor_id_fkey FOREIGN KEY (vendor_id) REFERENCES public.vendors(id) ON DELETE SET NULL;


--
-- Name: printer_print_jobs printer_print_jobs_printer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_print_jobs
    ADD CONSTRAINT printer_print_jobs_printer_id_fkey FOREIGN KEY (printer_id) REFERENCES public.printers(id) ON DELETE CASCADE;


--
-- Name: printer_snmp_config printer_snmp_config_printer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_snmp_config
    ADD CONSTRAINT printer_snmp_config_printer_id_fkey FOREIGN KEY (printer_id) REFERENCES public.printers(id) ON DELETE CASCADE;


--
-- Name: printer_status_history printer_status_history_printer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_status_history
    ADD CONSTRAINT printer_status_history_printer_id_fkey FOREIGN KEY (printer_id) REFERENCES public.printers(id) ON DELETE CASCADE;


--
-- Name: printer_supplies printer_supplies_printer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printer_supplies
    ADD CONSTRAINT printer_supplies_printer_id_fkey FOREIGN KEY (printer_id) REFERENCES public.printers(id) ON DELETE CASCADE;


--
-- Name: printers printers_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.printers
    ADD CONSTRAINT printers_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id) ON DELETE SET NULL;


--
-- Name: products products_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id) ON DELETE SET NULL;


--
-- Name: proxmox_alerts proxmox_alerts_config_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proxmox_alerts
    ADD CONSTRAINT proxmox_alerts_config_id_fkey FOREIGN KEY (config_id) REFERENCES public.proxmox_config(id) ON DELETE CASCADE;


--
-- Name: proxmox_config proxmox_config_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proxmox_config
    ADD CONSTRAINT proxmox_config_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: proxmox_snapshots proxmox_snapshots_config_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proxmox_snapshots
    ADD CONSTRAINT proxmox_snapshots_config_id_fkey FOREIGN KEY (config_id) REFERENCES public.proxmox_config(id) ON DELETE CASCADE;


--
-- Name: proxmox_thresholds proxmox_thresholds_config_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.proxmox_thresholds
    ADD CONSTRAINT proxmox_thresholds_config_id_fkey FOREIGN KEY (config_id) REFERENCES public.proxmox_config(id) ON DELETE CASCADE;


--
-- Name: server_health_alerts server_health_alerts_server_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.server_health_alerts
    ADD CONSTRAINT server_health_alerts_server_id_fkey FOREIGN KEY (server_id) REFERENCES public.servers(id) ON DELETE CASCADE;


--
-- Name: server_health_snapshots server_health_snapshots_server_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.server_health_snapshots
    ADD CONSTRAINT server_health_snapshots_server_id_fkey FOREIGN KEY (server_id) REFERENCES public.servers(id) ON DELETE CASCADE;


--
-- Name: server_remote_access_logs server_remote_access_logs_server_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.server_remote_access_logs
    ADD CONSTRAINT server_remote_access_logs_server_id_fkey FOREIGN KEY (server_id) REFERENCES public.servers(id) ON DELETE CASCADE;


--
-- Name: sla_breaches sla_breaches_escalated_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sla_breaches
    ADD CONSTRAINT sla_breaches_escalated_to_fkey FOREIGN KEY (escalated_to) REFERENCES public.users(id);


--
-- Name: sla_breaches sla_breaches_policy_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sla_breaches
    ADD CONSTRAINT sla_breaches_policy_id_fkey FOREIGN KEY (policy_id) REFERENCES public.sla_policies(id);


--
-- Name: sla_breaches sla_breaches_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sla_breaches
    ADD CONSTRAINT sla_breaches_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON DELETE CASCADE;


--
-- Name: sla_policies sla_policies_escalation_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sla_policies
    ADD CONSTRAINT sla_policies_escalation_to_fkey FOREIGN KEY (escalation_to) REFERENCES public.users(id);


--
-- Name: stock_movements stock_movements_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_movements
    ADD CONSTRAINT stock_movements_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: stock_movements stock_movements_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_movements
    ADD CONSTRAINT stock_movements_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: switch_alerts switch_alerts_switch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.switch_alerts
    ADD CONSTRAINT switch_alerts_switch_id_fkey FOREIGN KEY (switch_id) REFERENCES public.switches(id) ON DELETE CASCADE;


--
-- Name: switch_port_history switch_port_history_switch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.switch_port_history
    ADD CONSTRAINT switch_port_history_switch_id_fkey FOREIGN KEY (switch_id) REFERENCES public.switches(id) ON DELETE CASCADE;


--
-- Name: switch_ports switch_ports_switch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.switch_ports
    ADD CONSTRAINT switch_ports_switch_id_fkey FOREIGN KEY (switch_id) REFERENCES public.switches(id) ON DELETE CASCADE;


--
-- Name: task_comments task_comments_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.task_comments
    ADD CONSTRAINT task_comments_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE CASCADE;


--
-- Name: task_comments task_comments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.task_comments
    ADD CONSTRAINT task_comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: tasks tasks_assigned_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: tasks tasks_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: ticket_comments ticket_comments_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ticket_comments
    ADD CONSTRAINT ticket_comments_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON DELETE CASCADE;


--
-- Name: ticket_comments ticket_comments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ticket_comments
    ADD CONSTRAINT ticket_comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: tickets tickets_assigned_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES public.users(id);


--
-- Name: tickets tickets_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id);


--
-- Name: tickets tickets_escalated_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_escalated_to_fkey FOREIGN KEY (escalated_to) REFERENCES public.users(id);


--
-- Name: tickets tickets_requester_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_requester_id_fkey FOREIGN KEY (requester_id) REFERENCES public.employees(id);


--
-- Name: tickets tickets_sla_policy_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_sla_policy_id_fkey FOREIGN KEY (sla_policy_id) REFERENCES public.sla_policies(id);


--
-- Name: voip_extensions voip_extensions_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.voip_extensions
    ADD CONSTRAINT voip_extensions_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id) ON DELETE SET NULL;


--
-- Name: zk_employee_map zk_employee_map_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.zk_employee_map
    ADD CONSTRAINT zk_employee_map_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.zk_devices(id);


--
-- Name: zk_employee_map zk_employee_map_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.zk_employee_map
    ADD CONSTRAINT zk_employee_map_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id);


--
-- PostgreSQL database dump complete
--

\unrestrict gnelVUM5wkdRQEYHM3aJMUeXUlvZvkXLhvCJnGiEOLJW5CS22240FB0Z62dttZ9

