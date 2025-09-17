-- Create enum for user roles
CREATE TYPE public.user_role AS ENUM ('citizen', 'dispatcher', 'collector', 'admin');

-- Create enum for waste report status
CREATE TYPE public.report_status AS ENUM ('pending', 'assigned', 'in_progress', 'completed', 'cancelled');

-- Create enum for waste types
CREATE TYPE public.waste_type AS ENUM ('household', 'recyclable', 'organic', 'hazardous', 'bulky');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT,
  role user_role NOT NULL DEFAULT 'citizen',
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Create waste reports table
CREATE TABLE public.waste_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  citizen_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  waste_type waste_type NOT NULL,
  location_name TEXT NOT NULL,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  status report_status NOT NULL DEFAULT 'pending',
  photo_urls TEXT[] DEFAULT '{}',
  urgency_level INTEGER DEFAULT 1 CHECK (urgency_level BETWEEN 1 AND 5),
  assigned_to UUID REFERENCES public.profiles(id),
  assigned_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create status updates table for tracking changes
CREATE TABLE public.status_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES public.waste_reports(id) ON DELETE CASCADE,
  updated_by UUID NOT NULL REFERENCES public.profiles(id),
  old_status report_status,
  new_status report_status NOT NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waste_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.status_updates ENABLE ROW LEVEL SECURITY;

-- Create function to check user role
CREATE OR REPLACE FUNCTION public.get_user_role(user_uuid UUID)
RETURNS user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE user_id = user_uuid;
$$;

-- Profiles policies
CREATE POLICY "Users can view all profiles" 
  ON public.profiles FOR SELECT 
  USING (true);

CREATE POLICY "Users can update their own profile" 
  ON public.profiles FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile" 
  ON public.profiles FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

-- Waste reports policies
CREATE POLICY "Users can view all waste reports" 
  ON public.waste_reports FOR SELECT 
  USING (true);

CREATE POLICY "Citizens can create waste reports" 
  ON public.waste_reports FOR INSERT 
  WITH CHECK (
    auth.uid() IN (SELECT user_id FROM public.profiles WHERE id = citizen_id)
  );

CREATE POLICY "Citizens can update their own reports" 
  ON public.waste_reports FOR UPDATE 
  USING (
    citizen_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "Dispatchers and admins can update any report" 
  ON public.waste_reports FOR UPDATE 
  USING (
    public.get_user_role(auth.uid()) IN ('dispatcher', 'admin')
  );

-- Status updates policies
CREATE POLICY "Users can view status updates" 
  ON public.status_updates FOR SELECT 
  USING (true);

CREATE POLICY "Authorized users can create status updates" 
  ON public.status_updates FOR INSERT 
  WITH CHECK (
    updated_by IN (SELECT id FROM public.profiles WHERE user_id = auth.uid())
  );

-- Create function to automatically create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', 'New User'),
    COALESCE((NEW.raw_user_meta_data ->> 'role')::user_role, 'citizen')
  );
  RETURN NEW;
END;
$$;

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Create triggers for updated_at columns
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_waste_reports_updated_at
  BEFORE UPDATE ON public.waste_reports
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();